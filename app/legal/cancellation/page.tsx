export const metadata = {
  title: 'Cancellation & Refunds — VajraX 3D Printing',
  description: 'Cancellation and refund policy for VajraX Club Commercials 3D Printing Service.',
};

export default function CancellationPage() {
  return (
    <article className="prose-legal">
      <h1>Cancellation and Refunds</h1>
      <p className="effective-date">Effective date: 20 Aug 2026</p>

      <h2>1. Cancelling Before Printing Starts</h2>
      <p>
        You may cancel your order at any time while it is <strong>In Queue</strong> (before printing starts).
        Cancellations at this stage are eligible for a <strong>full refund</strong>.
      </p>

      <h2>2. Cancelling After Printing Has Started</h2>
      <p>
        Once your order status changes to <strong>Printing</strong>, it cannot be cancelled — filament and
        machine time have already been committed to your job.
      </p>

      <h2>3. Print Failures Due to Our Error</h2>
      <p>
        If your print fails to slice correctly, or fails during printing due to a printer/technical error on our
        end, we provide a <strong>free reprint</strong> at no extra cost. No refund is issued in this case,
        since we ensure your order is completed instead.
      </p>

      <h2>4. Refund Process &amp; Timeline</h2>
      <ul>
        <li>
          Approved refunds are processed to your <strong>original payment method</strong> within{' '}
          <strong>5–7 business days</strong>.
        </li>
        <li>
          We are currently unable to offer refunds via any method other than the original payment method used at
          checkout (no store credit, no alternate transfers).
        </li>
      </ul>

      <h2>5. Non-Refundable Situations</h2>
      <ul>
        <li>Orders cannot be cancelled or refunded once printing has begun.</li>
        <li>
          We do not accept refund or damage claims for issues reported after an order is marked{' '}
          <strong>Delivered</strong> and collected. Please inspect your print at pickup.
        </li>
        <li>
          Refunds are not provided when a print is produced correctly per your uploaded file and chosen
          specifications, but doesn't match your personal expectations of the design itself.
        </li>
      </ul>

      <h2>6. How to Request a Cancellation/Refund</h2>
      <p>
        Use the cancel option on your Track Orders page (while queued), or email{' '}
        <a href="mailto:admin.vajrax@gmail.com">admin.vajrax@gmail.com</a> with your Order ID.
      </p>

      <h2>7. Contact</h2>
      <p>
        For cancellation or refund questions:{' '}
        <a href="mailto:admin.vajrax@gmail.com">admin.vajrax@gmail.com</a>, Mon–Sun, 9 AM – 9 PM.
      </p>
    </article>
  );
}
