export const metadata = {
  title: 'Contact Us — VajraX 3D Printing',
  description: 'Get in touch with VajraX Club Commercials for order queries and support.',
};

export default function ContactPage() {
  return (
    <article className="prose-legal">
      <h1>Contact Us</h1>

      <p>
        Have a question, need help with an order, or want to know more about our 3D printing service?
      </p>

      <div className="not-prose my-8 rounded-xl border border-white/10 bg-white/5 p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1 font-['Inter']">Organisation</p>
          <p className="text-white font-['Inter'] font-medium">Vajrax Club Commercials</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1 font-['Inter']">Address</p>
          <address className="text-zinc-300 font-['Inter'] not-italic leading-relaxed">
            Makerspace Lab, Basement, P3 Block<br />
            S-VYASA School of Advanced Studies<br />
            Sattva Global City Campus<br />
            Raja Rajeshwari Nagar<br />
            Bengaluru, Karnataka – 560059, India
          </address>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1 font-['Inter']">Email</p>
          <a
            href="mailto:admin.vajrax@gmail.com"
            className="text-cyan-400 hover:text-cyan-300 font-['Inter'] transition-colors"
          >
            admin.vajrax@gmail.com
          </a>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-1 font-['Inter']">Support Hours</p>
          <p className="text-zinc-300 font-['Inter']">Monday – Sunday, 9:00 AM – 9:00 PM</p>
        </div>
      </div>

      <p className="text-zinc-400">
        We typically respond within 24 hours. For order-specific queries, please have your{' '}
        <strong className="text-white">Order ID</strong> ready.
      </p>
    </article>
  );
}
