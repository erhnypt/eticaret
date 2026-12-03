import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Gizlilik Politikası' };

/** App Store / Google Play için zorunlu gizlilik politikası sayfası. Yayın öncesi hukuki metinle değiştirilmelidir. */
export default function Privacy() {
  return (
    <article className="prose mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-extrabold">Gizlilik Politikası</h1>
      <p>Bu politika, E-Ticaret uygulaması ve web sitesini kullanırken hangi kişisel verilerin işlendiğini açıklar.</p>
      <h2 className="text-xl font-bold">Topladığımız veriler</h2>
      <ul className="list-disc pl-6"><li>Hesap bilgileri: ad, soyad, e-posta, telefon.</li><li>Sipariş ve teslimat adresi bilgileri.</li><li>Bildirim göndermek için cihaz token&apos;ı (izin verirseniz).</li><li>Apple/Google ile giriş yaptığınızda sağlayıcının paylaştığı kimlik ve e-posta.</li></ul>
      <h2 className="text-xl font-bold">Kullanım amaçları</h2>
      <p>Siparişlerin işlenmesi, ödeme ve teslimat, müşteri desteği ve güvenlik. Kart bilgileriniz tarafımızca saklanmaz; ödeme sağlayıcısı tarafından işlenir.</p>
      <h2 className="text-xl font-bold">Haklarınız</h2>
      <p>Verilerinize erişme, düzeltme ve silme talebinde bulunabilirsiniz. Hesabınızın silinmesi için bizimle iletişime geçin.</p>
      <h2 className="text-xl font-bold">İletişim</h2>
      <p>destek@example.com</p>
    </article>
  );
}
