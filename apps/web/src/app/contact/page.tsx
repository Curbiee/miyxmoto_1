import React from 'react';
import { Mail, Phone, Clock, MessageCircle } from 'lucide-react';
import { API_URL } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

async function getSettings() {
  try {
    const res = await fetch(`${API_URL}/api/store/settings`, { cache: 'no-store' });
    return res.ok ? await res.json() : {};
  } catch {
    return {};
  }
}

export default async function ContactPage() {
  const settings = await getSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar storeName={settings.storeName} announcementText={settings.announcementText} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-sm">
          <span className="rounded-full bg-[#800020]/10 px-3 py-1 text-xs font-bold text-[#800020]">
            Customer Support
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-[#101010]">
            Contact {settings.storeName || 'MiyxMoto Shop'}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Have a question about an order, manual payment verification, or product availability?
            Reach out to our team using the verified channels below.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-neutral-200 p-5">
              <Mail className="h-5 w-5 text-[#800020]" />
              <h2 className="mt-3 text-sm font-bold text-[#101010]">Email Support</h2>
              <p className="mt-1 text-sm text-neutral-600">
                {settings.contactEmail || 'support@miyxmoto.shop'}
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-5">
              <Phone className="h-5 w-5 text-[#800020]" />
              <h2 className="mt-3 text-sm font-bold text-[#101010]">Phone / Viber</h2>
              <p className="mt-1 text-sm text-neutral-600">
                {settings.contactPhone || '+63 917 888 0199'}
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-5">
              <Clock className="h-5 w-5 text-[#800020]" />
              <h2 className="mt-3 text-sm font-bold text-[#101010]">Operating Hours</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Daily 9:00 AM – 11:00 PM (Asia/Manila)
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-5">
              <MessageCircle className="h-5 w-5 text-[#800020]" />
              <h2 className="mt-3 text-sm font-bold text-[#101010]">Order Inquiries</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Include your Order Reference (e.g. MXM-...) and checkout email for faster help.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer
        storeName={settings.storeName}
        description={settings.description}
        contactEmail={settings.contactEmail}
        contactPhone={settings.contactPhone}
        socialLinks={settings.socialLinks}
      />
    </div>
  );
}
