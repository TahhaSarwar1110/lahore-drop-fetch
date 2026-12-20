import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, MessageCircle, Facebook, Instagram, Twitter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openCookieSettings } from "@/components/AdvertisingPrivacy";
import { BUSINESS_WHATSAPP_NUMBER, BUSINESS_PHONE_DISPLAY, buildWhatsAppUrl } from "@/utils/whatsapp";
import logo from "@/assets/tabedaar-logo.png";

export const Footer = () => {
  const quickLinks = [
    { label: "Home", href: "/" },
    { label: "Place Order", href: "/place-order" },
    { label: "Track Order", href: "/track" },
    { label: "Contact Us", href: "/contact" },
    { label: "Overseas Shopping Guide", href: "/blog/pakistani-shopping-guide" },
  ];

  const legalLinks = [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Data Deletion", href: "/data-deletion" },
  ];

  return (
    <footer className="footer-dark">
      <div className="container mx-auto px-4 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="rounded-2xl bg-card px-4 py-3">
                <img
                  src={logo}
                  alt="Tabedaar.com Logo"
                  className="h-auto w-48 md:w-60 object-contain"
                />
              </div>
            </div>
            <p className="text-white/70 mb-6 text-sm leading-relaxed">
              Your personal shopper in Pakistan. We help overseas Pakistanis and local customers shop anything with complete transparency and reliability.
            </p>
            
            {/* WhatsApp CTA */}
            <a 
              href={buildWhatsAppUrl(BUSINESS_WHATSAPP_NUMBER)} 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Button 
                className="rounded-xl gap-2 bg-success hover:bg-success/90 text-white font-medium"
              >
                <MessageCircle className="h-5 w-5" />
                Chat on WhatsApp
              </Button>
            </a>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-lg mb-5 text-white">Quick Links</h4>
            <ul className="space-y-3">
              {quickLinks.map((link, index) => (
                <li key={index}>
                  <Link 
                    to={link.href} 
                    className="text-white/70 hover:text-white transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="font-semibold text-lg mb-5 text-white">Contact Us</h4>
            <ul className="space-y-4">
              <li>
                <a 
                  href="https://www.google.com/maps/search/?api=1&query=IP+Building%2C+Gulberg%2C+Lahore%2C+Pakistan" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 text-white/70 hover:text-white transition-colors text-sm"
                >
                  <MapPin className="h-5 w-5 mt-0.5 flex-shrink-0" />
                  <span>IP Building, Gulberg, Lahore, Pakistan</span>
                </a>
              </li>
              <li>
                <a 
                  href={`tel:+${BUSINESS_WHATSAPP_NUMBER}`} 
                  className="flex items-center gap-3 text-white/70 hover:text-white transition-colors text-sm"
                >
                  <Phone className="h-5 w-5 flex-shrink-0" />
                  <span>{BUSINESS_PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a 
                  href="mailto:contact@tabedaar.com"
                  className="flex items-center gap-3 text-white/70 hover:text-white transition-colors text-sm"
                >
                  <Mail className="h-5 w-5 flex-shrink-0" />
                  <span>contact@tabedaar.com</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Social & Legal */}
          <div>
            <h4 className="font-semibold text-lg mb-5 text-white">Follow Us</h4>
            <div className="flex gap-3 mb-6">
              <a 
                href="#" 
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                <Facebook className="h-5 w-5 text-white" />
              </a>
              <a 
                href="#" 
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                <Instagram className="h-5 w-5 text-white" />
              </a>
              <a 
                href="#" 
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                <Twitter className="h-5 w-5 text-white" />
              </a>
            </div>

            <h4 className="font-semibold text-sm mb-3 text-white">Legal</h4>
            <ul className="space-y-2">
              {legalLinks.map((link, index) => (
                <li key={index}>
                  <Link 
                    to={link.href} 
                    className="text-white/70 hover:text-white transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <Button variant="link" className="mt-2 px-0" onClick={openCookieSettings}>Cookie settings</Button>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="container mx-auto px-4 py-4">
          <p className="text-center text-sm text-white/50">
            &copy; {new Date().getFullYear()} Tabedaar.com. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};