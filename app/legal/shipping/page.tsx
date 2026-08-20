export const metadata = {
  title: 'Shipping Policy — VajraX 3D Printing',
  description: 'Shipping and pickup policy for VajraX Club Commercials 3D Printing Service.',
};

export default function ShippingPage() {
  return (
    <article className="prose-legal">
      <h1>Shipping Policy</h1>
      <p className="effective-date">Effective date: 20 Aug 2026</p>

      <h2>1. Current Delivery Mode: Lab Pickup Only</h2>
      <p>
        At this time, Vajrax offers <strong>Lab Pickup only</strong>. All completed orders must be collected in
        person from:
      </p>
      <blockquote>
        Makerspace Lab, Basement, P3 Block, S-VYASA School of Advanced Studies, Sattva Global City Campus, Raja
        Rajeshwari Nagar, Bengaluru, Karnataka – 560059
      </blockquote>
      <p>
        There is <strong>no delivery charge</strong> for lab pickup.
      </p>

      <h2>2. Pickup Timeline</h2>
      <ul>
        <li>
          Your order will be ready for pickup once printing is complete and has passed a quick quality check.
          Track real-time status — Placed, Awaiting Payment, In Queue, Printing, Ready/Shipped, Delivered — on
          your Track Orders page.
        </li>
        <li>
          Because we run a limited number of printers (2x Bambu Lab A1, 1x Bambu Lab H2D), orders are processed
          in queue order, and pickup timelines depend on your queue position and the estimated print time shown
          at checkout.
        </li>
      </ul>

      <h2>3. Verifying Your Pickup</h2>
      <p>
        To collect your order, you'll need to show your <strong>Order ID / OTP</strong>, available on your Track
        Orders page, at the time of pickup. This verifies your identity and ensures the correct order is
        released.
      </p>

      <h2>4. PAN India Delivery — Coming Soon</h2>
      <p>
        We're working on PAN India delivery for the future. This option is currently disabled and will be
        enabled once ready.
      </p>

      <h2>5. Questions</h2>
      <p>
        For pickup-related questions, contact{' '}
        <a href="mailto:admin.vajrax@gmail.com">admin.vajrax@gmail.com</a>.
      </p>
    </article>
  );
}
