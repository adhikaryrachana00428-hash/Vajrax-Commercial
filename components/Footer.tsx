import Link from 'next/link';

const footerLinks = [
  { label: 'Terms & Conditions', href: '/legal/terms' },
  { label: 'Privacy Policy', href: '/legal/privacy' },
  { label: 'Shipping Policy', href: '/legal/shipping' },
  { label: 'Cancellation & Refunds', href: '/legal/cancellation' },
  { label: 'Contact Us', href: '/legal/contact' },
];

export default function Footer() {
  return (
    <footer className="relative z-10 w-full border-t border-white/5 bg-black/60 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-zinc-600 text-xs font-['Inter']">
          © {new Date().getFullYear()} Vajrax Club Commercials. All rights reserved.
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-zinc-500 hover:text-zinc-200 text-xs font-['Inter'] transition-colors duration-200"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
