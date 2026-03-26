'use client';
export const dynamic = "force-dynamic";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { bookingsApi } from '@/lib/api-client';
import { isValidEmail } from '@/lib/security';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import {
  CreditCard,
  Banknote,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface CartItem {
  id: string | number;
  cartId?: string | number;
  title: string;
  image: string;
  date: string;
  adults: number;
  children: number;
  infants: number;
  total: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, removeFromCart } = useCart();
  const { formatPrice, currency } = useCurrency();
  const { t } = useI18n();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('iyzico');
  const [processing, setProcessing] = useState(false);
  const [iyzicoFormHtml, setIyzicoFormHtml] = useState<string | null>(null);
  const iyzicoFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const cartItems: CartItem[] = cart || [];
  const subtotal = cartItems.reduce((s, item) => s + (item.total || 0), 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  // Execute Iyzico scripts when form HTML is loaded
  useEffect(() => {
    if (iyzicoFormHtml && iyzicoFormRef.current) {
      iyzicoFormRef.current.innerHTML = iyzicoFormHtml;
      // Execute scripts in the injected HTML
      const scripts = iyzicoFormRef.current.querySelectorAll('script');
      scripts.forEach((oldScript) => {
        const newScript = document.createElement('script');
        if (oldScript.src) {
          newScript.src = oldScript.src;
        } else {
          newScript.textContent = oldScript.textContent;
        }
        oldScript.parentNode?.replaceChild(newScript, oldScript);
      });
    }
  }, [iyzicoFormHtml]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (processing) return;

    if (!firstName || !lastName || !email || !phone) {
      toast(t('fill_contact_info') || 'Please fill in all contact information.', 'warning');
      return;
    }

    if (!isValidEmail(email)) {
      toast(t('invalid_email') || 'Please enter a valid email address.', 'error');
      return;
    }

    if (cartItems.length === 0) {
      toast(t('cart_empty') || 'Your cart is empty.', 'warning');
      return;
    }

    setProcessing(true);

    try {
      if (paymentMethod === 'iyzico' || paymentMethod === 'card') {
        // Iyzico payment flow
        const res = await fetch('/api/payments/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            cartItems: cartItems.map(item => ({
              tourId: String(item.id),
              adultCount: item.adults || 1,
              childCount: item.children || 0,
            })),
            firstName,
            lastName,
            email,
            phone,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          toast(data.error || 'Payment initialization failed', 'error');
          setProcessing(false);
          return;
        }

        // Show Iyzico checkout form
        setIyzicoFormHtml(data.checkoutFormContent);
        // Clear cart after initializing payment
        cartItems.forEach(item => removeFromCart(item.cartId || item.id));
      } else {
        // Cash payment — create bookings directly
        for (const item of cartItems) {
          await bookingsApi.create({
            tourId: String(item.id),
            adultCount: item.adults || 1,
            childCount: item.children || 0,
          });
        }

        cartItems.forEach(item => removeFromCart(item.cartId || item.id));
        toast(t('booking_confirmed') || 'Booking confirmed! Redirecting to your profile...', 'success');
        router.push('/profile?tab=bookings');
      }
    } catch {
      toast(t('booking_error') || 'Failed to create booking. Please try again.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="checkout-wrapper">
      <section className="info-hero" style={{
        height: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)', color: 'white',
        marginBottom: '3rem'
      }}>
        <div>
          <h1 style={{ fontSize: '3.5rem', fontFamily: "'Playfair Display', serif", marginBottom: '1rem' }}>{t('Checkout')}</h1>
          <p style={{ opacity: 0.8 }}>{t('Complete your booking securely')}</p>
        </div>
      </section>

      <div className="checkout-page">
        <form className="checkout-grid" onSubmit={handleSubmit}>
          {/* Left Column */}
          <div className="checkout-left">
            {/* Contact Info */}
            <div className="checkout-card">
              <h2>{t('contact_info') || 'Contact Information'}</h2>
              <div className="form-row">
                <div className="form-group">
                  <label>{t('first_name') || 'First Name'}</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    placeholder="John"
                  />
                </div>
                <div className="form-group">
                  <label>{t('last_name') || 'Last Name'}</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    placeholder="Doe"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="john@example.com"
                  />
                </div>
                <div className="form-group">
                  <label>{t('phone') || 'Phone'}</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    placeholder="+90 555 123 4567"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="checkout-card">
              <h2>{t('payment_method') || 'Payment Method'}</h2>
              <div className="payment-options">
                <label className={`payment-opt ${paymentMethod === 'iyzico' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="payment"
                    value="iyzico"
                    checked={paymentMethod === 'iyzico'}
                    onChange={() => setPaymentMethod('iyzico')}
                  />
                  <CreditCard size={20} />
                  <span>{t('credit_card') || 'Credit / Debit Card'}</span>
                </label>
                <label className={`payment-opt ${paymentMethod === 'cash' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="payment"
                    value="cash"
                    checked={paymentMethod === 'cash'}
                    onChange={() => setPaymentMethod('cash')}
                  />
                  <Banknote size={20} />
                  <span>{t('pay_cash') || 'Pay at Location'}</span>
                </label>
              </div>

              {paymentMethod === 'iyzico' && (
                <div style={{ 
                  background: '#f8fafc', borderRadius: '12px', padding: '1rem',
                  border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.75rem'
                }}>
                  <ShieldCheck size={20} style={{ color: '#16a34a', flexShrink: 0 }} />
                  <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
                    {t('iyzico_secure') || 'Your payment will be securely processed by iyzico. Card details are never stored on our servers.'}
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary checkout-submit-btn"
              disabled={processing || cartItems.length === 0}
            >
              <ShieldCheck size={18} />
              {processing ? 'Processing...' : `${t('complete_booking') || 'Complete Booking'} • ${formatPrice(total)}`}
            </button>
          </div>

          {/* Right Column - Order Summary */}
          <div className="checkout-right">
            <div className="order-summary">
              <h2>{t('order_summary') || 'Order Summary'}</h2>
              {cartItems.length === 0 ? (
                <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem 0' }}>
                  {t('cart_empty') || 'Your cart is empty'}
                </p>
              ) : (
                <>
                  {cartItems.map((item, index) => (
                    <div key={`${item.id}-${index}`} className="order-summary-item">
                      <img src={item.image} alt={item.title} />
                      <div className="item-info">
                        <h4>{item.title}</h4>
                        <p>{item.date} &bull; {item.adults}A {item.children > 0 ? `${item.children}C ` : ''}{item.infants > 0 ? `${item.infants}I` : ''}</p>
                        <strong>{formatPrice(item.total)}</strong>
                      </div>
                      <button
                        type="button"
                        className="remove-item-btn"
                        onClick={() => removeFromCart(item.cartId || item.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}

                  <div className="price-breakdown">
                    <div className="price-row">
                      <span>Subtotal</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="price-row">
                      <span>{t('tax') || 'Tax'} (8%)</span>
                      <span>{formatPrice(tax)}</span>
                    </div>
                    <div className="price-row total">
                      <span>{t('total') || 'Total'}</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </form>

        {/* Iyzico Checkout Form */}
        {iyzicoFormHtml && (
          <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 2rem' }}>
            <div style={{
              background: 'white', borderRadius: '24px', padding: '2rem',
              border: '1px solid #eef2f6', boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
            }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.5rem', color: 'var(--secondary, #1e293b)', textAlign: 'center' }}>
                {t('secure_payment') || 'Secure Payment'}
              </h2>
              <div ref={iyzicoFormRef} id="iyzipay-checkout-form" />
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .checkout-page {
          max-width: 1400px; /* matched to global container logic optionally, or leave as is */
          margin: 0 auto;
          padding: 0 0 6rem; /* Removed top padding because of hero section */
        }
        .checkout-grid {
          padding: 0 2rem;
          max-width: 1200px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 3rem;
          align-items: start;
        }
        .checkout-card {
          background: white;
          border-radius: 24px;
          padding: 2rem;
          margin-bottom: 1.5rem;
          border: 1px solid #eef2f6;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
        }
        .checkout-card h2 {
          font-size: 1.2rem;
          font-weight: 700;
          margin-bottom: 1.5rem;
          color: var(--secondary, #1e293b);
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          margin-bottom: 1rem;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .form-group.full { grid-column: 1 / -1; }
        .form-group label {
          font-size: 0.85rem;
          font-weight: 600;
          color: #475569;
        }
        .form-group input {
          padding: 0.9rem 1rem;
          border: 2px solid #f1f5f9;
          border-radius: 14px;
          font-size: 0.95rem;
          transition: border-color 0.2s;
          outline: none;
        }
        .form-group input:focus {
          border-color: var(--primary);
        }
        .payment-options {
          display: flex;
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        .payment-opt {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
          padding: 1.2rem;
          border: 2px solid #f1f5f9;
          border-radius: 16px;
          cursor: pointer;
          transition: all 0.3s;
          font-weight: 600;
          font-size: 0.85rem;
          color: #64748b;
        }
        .payment-opt input { display: none; }
        .payment-opt.active {
          border-color: var(--primary);
          background: rgba(89, 69, 174, 0.05);
          color: var(--primary);
        }
        .card-form {
          margin-top: 1rem;
        }
        .card-form .form-group { margin-bottom: 1rem; }
        .checkout-submit-btn {
          width: 100%;
          padding: 1.2rem;
          font-size: 1.1rem;
          font-weight: 700;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          margin-top: 0.5rem;
        }
        .checkout-submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .order-summary {
          background: white;
          border-radius: 24px;
          padding: 2rem;
          border: 1px solid #eef2f6;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
          position: sticky;
          top: 100px;
        }
        .order-summary h2 {
          font-size: 1.2rem;
          font-weight: 700;
          margin-bottom: 1.5rem;
          color: var(--secondary, #1e293b);
        }
        .order-summary-item {
          display: flex;
          gap: 1rem;
          padding: 1rem 0;
          border-bottom: 1px solid #f1f5f9;
          align-items: center;
        }
        .order-summary-item img {
          width: 70px;
          height: 70px;
          border-radius: 14px;
          object-fit: cover;
        }
        .item-info {
          flex: 1;
        }
        .item-info h4 {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--secondary, #1e293b);
        }
        .item-info p {
          font-size: 0.8rem;
          color: #94a3b8;
          margin: 4px 0;
        }
        .item-info strong {
          color: var(--primary);
          font-size: 0.9rem;
        }
        .remove-item-btn {
          background: none;
          border: none;
          color: #ef4444;
          cursor: pointer;
          padding: 8px;
          border-radius: 8px;
          transition: background 0.2s;
        }
        .remove-item-btn:hover { background: #fef2f2; }
        .price-breakdown {
          margin-top: 1.5rem;
          padding-top: 1.5rem;
          border-top: 2px solid #f1f5f9;
        }
        .price-row {
          display: flex;
          justify-content: space-between;
          padding: 0.6rem 0;
          font-size: 0.95rem;
          color: #64748b;
        }
        .price-row.total {
          font-size: 1.2rem;
          font-weight: 800;
          color: var(--secondary, #1e293b);
          border-top: 2px solid #f1f5f9;
          margin-top: 0.5rem;
          padding-top: 1rem;
        }
        @media (max-width: 768px) {
          .checkout-grid { grid-template-columns: 1fr; }
          .payment-options { flex-direction: column; }
          .form-row { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
