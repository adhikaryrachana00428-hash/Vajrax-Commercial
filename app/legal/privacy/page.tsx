export const metadata = {
  title: 'Privacy Policy — VajraX 3D Printing',
  description: 'Privacy Policy for VajraX Club Commercials 3D Printing Service.',
};

export default function PrivacyPage() {
  return (
    <article className="prose-legal">
      <h1>Privacy Policy</h1>
      <p className="effective-date">Effective date: 20 Aug 2026</p>

      <p>
        Vajrax Club Commercials ("Vajrax", "we", "us") operates vajrax.club/3dprinting. This Privacy Policy
        explains what information we collect, how we use it, and how we protect it.
      </p>

      <h2>1. Information We Collect</h2>
      <p>When you sign up and place an order, we collect:</p>
      <ul>
        <li>Full name</li>
        <li>Email address</li>
        <li>WhatsApp number</li>
        <li>Shipping/pickup address details (as applicable)</li>
        <li>Order details (STL file, print configuration, order history, payment status)</li>
      </ul>

      <h2>2. Your Uploaded Files</h2>
      <ul>
        <li>STL files you upload are used only to generate a print quote and produce your order.</li>
        <li>
          Once your order is marked Delivered, the STL file is <strong>permanently deleted</strong> from our
          database. We do not retain, share, or reuse your design files after this point.
        </li>
      </ul>

      <h2>3. Payment Information</h2>
      <p>
        Payments are processed by <strong>Razorpay</strong>, our third-party payment gateway partner. We do not
        collect or store your card, UPI, or bank account details — these are handled directly and securely by
        Razorpay under their own privacy and security policies.
      </p>

      <h2>4. Analytics</h2>
      <p>
        We use <strong>Google Analytics</strong> to understand website usage (e.g., pages visited, general
        traffic patterns) to help us improve our service. Google Analytics may use cookies for this purpose; you
        can manage cookie preferences via your browser settings.
      </p>

      <h2>5. How We Use Your Information</h2>
      <ul>
        <li>Process and fulfil your 3D printing orders</li>
        <li>Communicate order updates (email/WhatsApp)</li>
        <li>Maintain order records for accounting, dispute resolution, and legal compliance</li>
        <li>Improve our website and services</li>
      </ul>

      <h2>6. Data Retention</h2>
      <p>
        Order records (excluding the STL file itself) — name, contact details, order ID, pricing, and delivery
        status — are retained after delivery for proof-of-record and accounting purposes.
      </p>
      <p>We do not sell or rent your personal information to third parties.</p>

      <h2>7. Data Security</h2>
      <p>
        We take reasonable measures to protect your information. However, no method of electronic storage or
        transmission is 100% secure, and we cannot guarantee absolute security.
      </p>

      <h2>8. Your Rights</h2>
      <p>
        Contact us at <a href="mailto:admin.vajrax@gmail.com">admin.vajrax@gmail.com</a> to request access to,
        correction of, or deletion of your personal information, subject to our record-keeping obligations above.
      </p>

      <h2>9. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy periodically. Continued use of our website constitutes acceptance of
        the revised policy.
      </p>

      <h2>10. Contact Us</h2>
      <p>
        For privacy-related questions, email{' '}
        <a href="mailto:admin.vajrax@gmail.com">admin.vajrax@gmail.com</a>.
      </p>
    </article>
  );
}
