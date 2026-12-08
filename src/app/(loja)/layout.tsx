import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";
import Footer, { WhatsFloat } from "@/components/Footer";
import CartDrawer, { CartToast } from "@/components/CartDrawer";
import CouponBar from "@/components/CouponBar";
import GoogleTag from "@/components/GoogleTag";

export default function LojaLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <CartProvider>
      <CouponBar />
      <Header />
      <main>{children}</main>
      <Footer />
      <CartDrawer />
      <CartToast />
      <WhatsFloat />
      <GoogleTag />
    </CartProvider>
  );
}
