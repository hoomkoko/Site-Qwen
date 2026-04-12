/**
 * Email Templates for Phase 3 Email Sequences
 * Supports: Booking confirmation, reminder (24h), thank you (2h), cross-sell (7d)
 */

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

// Helper: Format date for display
function formatDate(date: Date): string {
  return date.toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Helper: Format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  }).format(amount);
}

/**
 * Booking Confirmation Email
 * Sent immediately after booking confirmation
 */
export function bookingConfirmationTemplate(data: {
  guestName: string;
  tourTitle: string;
  tourDate: Date;
  tourTime: string;
  meetingPoint: string;
  totalPrice: number;
  bookingId: string;
  bookingCode: string;
  tourUrl: string;
}): EmailTemplate {
  const subject = `✅ Booking Confirmed - ${data.bookingCode}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #007AFF; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; }
          .details { background: white; padding: 15px; border-left: 4px solid #007AFF; margin: 15px 0; }
          .footer { font-size: 12px; color: #666; margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; }
          .button { display: inline-block; background: #007AFF; color: white; padding: 12px 24px; border-radius: 4px; text-decoration: none; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Reservasyon Onaylandı!</h1>
          </div>
          <div class="content">
            <p>Merhaba ${data.guestName},</p>
            <p>Sealand Trip'te harika bir tur rezervasyonu yaptığınız için teşekkür ederiz. Aşağıda rezervasyon detaylarınızı bulabilirsiniz.</p>
            
            <div class="details">
              <strong>📋 Rezervasyon Kodu:</strong> ${data.bookingCode}<br>
              <strong>🎫 Tur:</strong> ${data.tourTitle}<br>
              <strong>📅 Tarih:</strong> ${formatDate(data.tourDate)}<br>
              <strong>🕐 Saat:</strong> ${data.tourTime}<br>
              <strong>📍 Buluşma Noktası:</strong> ${data.meetingPoint}<br>
              <strong>💰 Toplam Ücret:</strong> ${formatCurrency(data.totalPrice)}
            </div>

            <p>Lütfen aşağıdaki linke tıklayarak tur detaylarını görüntüleyin:</p>
            <a href="${data.tourUrl}" class="button">Tur Detaylarını Gör</a>

            <p><strong>⏰ Hatırlatmalar:</strong></p>
            <ul>
              <li>Tur başlamadan 24 saat öncesinde size bir hatırlatma göndereceğiz</li>
              <li>Lütfen kesinlikle belirtilen saatte ve yerde bulunun</li>
              <li>Sorularınız varsa, bize info@sealandtrip.com adresinden yazabilirsiniz</li>
            </ul>
          </div>
          <div class="footer">
            <p>© 2026 Sealand Trip. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Merhaba ${data.guestName},

Sealand Trip'te harika bir tur rezervasyonu yaptığınız için teşekkür ederiz.

Rezervasyon Kodu: ${data.bookingCode}
Tur: ${data.tourTitle}
Tarih: ${formatDate(data.tourDate)}
Saat: ${data.tourTime}
Buluşma Noktası: ${data.meetingPoint}
Toplam Ücret: ${formatCurrency(data.totalPrice)}

Rezervasyonunızı onaylamak için lütfen aşağıdaki linke tıklayın:
${data.tourUrl}

Sorularınız varsa, bize info@sealandtrip.com adresinden yazabilirsiniz.

© 2026 Sealand Trip. Tüm hakları saklıdır.
  `;

  return { subject, html, text };
}

/**
 * Tour Reminder Email
 * Sent 24 hours before tour start
 */
export function tourReminderTemplate(data: {
  guestName: string;
  tourTitle: string;
  tourDate: Date;
  tourTime: string;
  meetingPoint: string;
  bookingCode: string;
  cancelUrl: string;
}): EmailTemplate {
  const subject = `🕐 Tur Satırı Yaklaşıyor - ${data.bookingCode}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #FF9500; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; }
          .details { background: white; padding: 15px; border-left: 4px solid #FF9500; margin: 15px 0; }
          .footer { font-size: 12px; color: #666; margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🕐 Tur Satırı Yaklaşıyor!</h1>
          </div>
          <div class="content">
            <p>Merhaba ${data.guestName},</p>
            <p>Rezerve ettiğiniz tur yarın başlıyor! Lütfen zamanında hazır olun.</p>
            
            <div class="details">
              <strong>📋 Rezervasyon Kodu:</strong> ${data.bookingCode}<br>
              <strong>🎫 Tur:</strong> ${data.tourTitle}<br>
              <strong>📅 Tarih & Saat:</strong> ${formatDate(data.tourDate)}<br>
              <strong>📍 Buluşma Noktası:</strong> ${data.meetingPoint}
            </div>

            <p><strong>⚠️ Önemli Bilgiler:</strong></p>
            <ul>
              <li>Lütfen 15 dakika erken gelmek için hazırlanın</li>
              <li>Uygun giyim ve ayakkabı giyin</li>
              <li>Su ve güneş kremi getireniz</li>
              <li>Geç kalmayın!</li>
            </ul>

            <p>Turunuza katılamayacaksanız, lütfen <a href="${data.cancelUrl}">burada</a> turunuzu iptal edin.</p>
          </div>
          <div class="footer">
            <p>© 2026 Sealand Trip. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Merhaba ${data.guestName},

Rezerve ettiğiniz tur yarın başlıyor!

Reservasyon Kodu: ${data.bookingCode}
Tur: ${data.tourTitle}
Tarih & Saat: ${formatDate(data.tourDate)}
Buluşma Noktası: ${data.meetingPoint}

Lütfen 15 dakika erken gelmek için hazırlanın.
Turunuza katılamayacaksanız, lütfen bunu bize bildirin.

${data.cancelUrl}

© 2026 Sealand Trip. Tüm hakları saklıdır.
  `;

  return { subject, html, text };
}

/**
 * Tour Thank You Email
 * Sent 2 hours after tour completion
 */
export function tourThankYouTemplate(data: {
  guestName: string;
  tourTitle: string;
  reviewUrl: string;
  loyaltyPoints: number;
}): EmailTemplate {
  const subject = `😊 Turunuz Nasıl Geçti? Bize Bildir!`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #34C759; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; }
          .details { background: white; padding: 15px; border-left: 4px solid #34C759; margin: 15px 0; }
          .footer { font-size: 12px; color: #666; margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; }
          .button { display: inline-block; background: #34C759; color: white; padding: 12px 24px; border-radius: 4px; text-decoration: none; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>😊 Turunuz Nasıl Geçti?</h1>
          </div>
          <div class="content">
            <p>Merhaba ${data.guestName},</p>
            <p>Sealand Trip'te harika bir tur deneyimi geçirdiğiniz için teşekkür ederiz!</p>
            
            <div class="details">
              <strong>🎫 Tur:</strong> ${data.tourTitle}<br>
              <strong>⭐ Puan Kazanıldı:</strong> ${data.loyaltyPoints} puan
            </div>

            <p>Lütfen aşağıdaki butona tıklayarak turunuzu değerlendirin. Yorumunuz diğer gezginlerin karar almalarına yardımcı olacaktır!</p>
            <a href="${data.reviewUrl}" class="button">Tur Yorum Yaz</a>

            <p><strong>💡 Bonus:</strong> İlk yorumunuzu yazarsanız 50 ekstra puan kazanacaksınız!</p>

            <p>Başka turlar hakkında bilgi almak için lütfen sitemizi ziyaret edin.</p>
          </div>
          <div class="footer">
            <p>© 2026 Sealand Trip. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Merhaba ${data.guestName},

Sealand Trip'te harika bir tur deneyimi geçirdiğiniz için teşekkür ederiz!

Tur: ${data.tourTitle}
Puan Kazanıldı: ${data.loyaltyPoints} puan

Lütfen aşağıdaki linke tıklayarak turunuzu değerlendirin:
${data.reviewUrl}

İlk yorumunuzu yazarsanız 50 ekstra puan kazanacaksınız!

© 2026 Sealand Trip. Tüm hakları saklıdır.
  `;

  return { subject, html, text };
}

/**
 * Cross-Sell / Related Tours Email
 * Sent 7 days after tour completion
 */
export function crossSellTemplate(data: {
  guestName: string;
  previousTourTitle: string;
  suggestedTour: {
    title: string;
    description: string;
    price: number;
    url: string;
  };
  discountCode?: string;
  discountPercent?: number;
}): EmailTemplate {
  const subject = `🎉 Siz için Özel Tur Önerisi - ${data.discountCode ? `${data.discountPercent}% İndirim` : ''}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #FF2D55; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 20px; }
          .tour-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #FF2D55; }
          .button { display: inline-block; background: #FF2D55; color: white; padding: 12px 24px; border-radius: 4px; text-decoration: none; margin: 15px 0; }
          .discount { background: #FFF3CD; color: #856404; padding: 15px; border-radius: 4px; margin: 15px 0; font-weight: bold; }
          .footer { font-size: 12px; color: #666; margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Siz için Özel Tur Önerisi</h1>
          </div>
          <div class="content">
            <p>Merhaba ${data.guestName},</p>
            <p><strong>"${data.previousTourTitle}"</strong> turunuzu beğendiğinizi biliyoruz. Sizin için benzer bir tur bulduk!</p>
            
            ${data.discountCode ? `<div class="discount">🎁 ${data.discountPercent}% İndirim Kodu: <code>${data.discountCode}</code></div>` : ''}

            <div class="tour-card">
              <h2 style="color: #FF2D55; margin-top: 0;">${data.suggestedTour.title}</h2>
              <p>${data.suggestedTour.description}</p>
              <p><strong>Fiyat:</strong> ${formatCurrency(data.suggestedTour.price)}</p>
              <a href="${data.suggestedTour.url}" class="button">Tur Detaylarını Gör</a>
            </div>

            <p>Size daha iyi tavsiyeler sunabilmesi için lütfen bize geri bildirim gönderin.</p>
          </div>
          <div class="footer">
            <p>© 2026 Sealand Trip. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Merhaba ${data.guestName},

"${data.previousTourTitle}" turunuzu beğendiğinizi biliyoruz. Sizin için benzer bir tur bulduk!

${data.discountCode ? `${data.discountPercent}% İndirim Kodu: ${data.discountCode}` : ''}

Tur Adı: ${data.suggestedTour.title}
Açıklama: ${data.suggestedTour.description}
Fiyat: ${formatCurrency(data.suggestedTour.price)}

Tur detaylarını görmek için:
${data.suggestedTour.url}

© 2026 Sealand Trip. Tüm hakları saklıdır.
  `;

  return { subject, html, text };
}

/**
 * Custom Email Template
 * For admin-created email campaigns
 */
export function customEmailTemplate(data: {
  subject: string;
  htmlContent: string;
  textContent?: string;
}): EmailTemplate {
  return {
    subject: data.subject,
    html: data.htmlContent,
    text: data.textContent || data.htmlContent.replace(/<[^>]*>/g, ''),
  };
}
