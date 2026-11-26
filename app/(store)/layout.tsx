import Navbar from "@/components/store/Navbar";
import Footer from "@/components/store/Footer";
import PageTracker from "@/components/store/PageTracker";
import AnnouncementBanner from "@/components/store/AnnouncementBanner";
import LiveReloader from "@/components/store/LiveReloader";
import { ToastProvider } from "@/components/ui/Toast";
import { getStoreCategories } from "@/lib/storefront";
import { getDeliverySettings } from "@/lib/delivery.server";
import { getContactEmail } from "@/lib/contact.server";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [cats, delivery, contactEmail] = await Promise.all([getStoreCategories(10), getDeliverySettings(), getContactEmail()]);
  const categories = cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, emoji: c.emoji }));

  return (
    <ToastProvider>
      <div className="flex flex-col min-h-screen bg-white dark:bg-[#060B18]">
        <PageTracker />
        <LiveReloader />
        <AnnouncementBanner />
        <Navbar categories={categories} freeDeliveryThreshold={delivery.freeThreshold} />
        <main className="flex-1">{children}</main>
        <Footer contactEmail={contactEmail} />
      </div>
    </ToastProvider>
  );
}
