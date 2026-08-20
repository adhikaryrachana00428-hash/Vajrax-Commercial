export const metadata = {
  title: 'Terms & Conditions — VajraX 3D Printing',
  description: 'Terms and Conditions for VajraX Club Commercials 3D Printing Service.',
};

export default function TermsPage() {
  return (
    <article className="prose-legal">
      <h1>Terms and Conditions</h1>
      <p className="effective-date">Effective date: 20 Aug 2026</p>

      <p>
        Welcome to <strong>Vajrax Club Commercials</strong> ("Vajrax", "we", "us", "our"), an informally run,
        student-operated 3D printing service based at the Makerspace Lab, VajraX Robotics Club, S-VYASA School
        of Advanced Studies, Sattva Global City Campus, Raja Rajeshwari Nagar, Bengaluru, Karnataka – 560059,
        India, accessible at vajrax.club/3dprinting.
      </p>
      <p>
        By creating an account, uploading a file, or placing an order on our website, you agree to these Terms
        and Conditions. Please read them carefully.
      </p>

      <h2>1. About the Service</h2>
      <ul>
        <li>
          Vajrax operates a limited fleet of 3D printers (2x Bambu Lab A1, 1x Bambu Lab H2D) out of our college
          makerspace, available on a slot/queue basis.
        </li>
        <li>
          Orders are placed through our <strong>Slicer Engine</strong>: you upload an STL file, which we process
          using OrcaSlicer (CLI) on our backend to estimate filament weight and generate a price quote based on
          your selected print quality, infill density, and filament colour.
        </li>
        <li>
          All prints are currently produced using <strong>PLA+ filament only</strong>. See Section 6 for material
          properties and handling guidance.
        </li>
      </ul>

      <h2>2. Order Placement &amp; Queueing</h2>
      <ul>
        <li>
          Once payment is confirmed, your order enters our print queue. Because we operate with only 3 printers,
          orders are processed in the order received.
        </li>
        <li>
          You can track your order status, queue position, and estimated timelines from your{' '}
          <strong>Track Orders</strong> page.
        </li>
        <li>
          Estimated print times are approximate and may vary due to printer availability, maintenance, or
          technical issues.
        </li>
      </ul>

      <h2>3. Pricing</h2>
      <ul>
        <li>
          Pricing is calculated on total billable weight (model + support/raft) at the per-gram rate for your
          selected print quality (Standard/Precision).
        </li>
        <li>
          Prices shown at checkout are final and inclusive of filament and processing cost for the selected
          configuration. Delivery charges, where applicable in future, will be shown separately.
        </li>
      </ul>

      <h2>4. File Handling</h2>
      <ul>
        <li>
          Uploaded STL files are used solely to generate your print and are retained only until your order is
          marked <strong>Delivered</strong>, after which the file is permanently deleted from our systems.
        </li>
        <li>
          Other order details (order ID, pricing, timestamps, delivery status) are retained after delivery for
          record-keeping purposes. See our Privacy Policy for details.
        </li>
      </ul>

      <h2>5. Ownership &amp; Liability After Delivery</h2>
      <ul>
        <li>
          Once an order is marked Delivered and handed over to you (or your representative) at pickup, the
          printed object becomes <strong>solely your property</strong>.
        </li>
        <li>
          Vajrax is not responsible for how, where, or for what purpose the printed part is subsequently used,
          installed, or modified.
        </li>
        <li>
          We do not entertain claims of damage, defect, or dissatisfaction reported <strong>after</strong> the
          point of delivery. Please inspect your print at pickup.
        </li>
        <li>
          We reserve the right to refuse or cancel any order we reasonably believe involves illegal parts, weapon
          components, copyright/trademark-infringing designs, or content that violates applicable law or our
          institution's policies.
        </li>
      </ul>

      <h2>6. Material Properties — PLA+ Filament</h2>
      <p>
        All prints are currently made using PLA+ (a toughened variant of standard PLA). Please note before
        ordering:
      </p>
      <ul>
        <li>
          <strong>Heat sensitivity:</strong> PLA+ softens and can warp above approx. 55–60°C. Do not leave
          prints in direct sunlight, parked vehicles, near stoves/heaters, or in a dishwasher/microwave.
        </li>
        <li>
          <strong>Not food-safe by default:</strong> unless specifically discussed with us, do not use PLA+
          prints for direct, prolonged contact with food or beverages.
        </li>
        <li>
          <strong>Impact &amp; load-bearing use:</strong> PLA+ is tougher than standard PLA but more brittle
          than engineering plastics (ABS/PETG) under sudden impact. FDM prints are also layer-based — typically
          stronger along layers than across them. Avoid critical structural, high-load, or safety-critical
          applications.
        </li>
        <li>
          <strong>Outdoor/UV exposure:</strong> prolonged sunlight can cause discoloration and brittleness over
          time.
        </li>
        <li>
          <strong>Dimensional tolerance:</strong> standard FDM printing carries a typical tolerance of
          ±0.2–0.3mm; parts needing tight mechanical fits should account for this.
        </li>
        <li>
          <strong>Post-processing:</strong> support/raft removal may leave minor marks at contact points — this
          is normal for FDM prints, not a defect.
        </li>
      </ul>

      <h2>7. Payments</h2>
      <ul>
        <li>
          All payments are processed securely through Razorpay. We do not store your card, UPI, or banking
          details on our servers.
        </li>
      </ul>

      <h2>8. Limitation of Liability</h2>
      <p>
        Vajrax, its student operators, and S-VYASA University shall not be liable for any indirect, incidental,
        or consequential damages arising from the use of printed products, production delays, or technical
        failures beyond our reasonable control.
      </p>

      <h2>9. Changes to These Terms</h2>
      <p>
        We may update these Terms periodically. Continued use of the website after changes constitutes
        acceptance of the updated Terms.
      </p>

      <h2>10. Governing Law</h2>
      <p>
        These Terms are governed by the laws of India, and any disputes shall be subject to the exclusive
        jurisdiction of the courts in Bengaluru, Karnataka.
      </p>

      <h2>11. Contact</h2>
      <p>
        For questions about these Terms, reach us at{' '}
        <a href="mailto:admin.vajrax@gmail.com">admin.vajrax@gmail.com</a>.
      </p>
    </article>
  );
}
