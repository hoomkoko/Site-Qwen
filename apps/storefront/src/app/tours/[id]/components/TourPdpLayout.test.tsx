import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TourPdpLayout } from './TourPdpLayout';

describe('TourPdpLayout', () => {
  it('keeps the main content ahead of the booking sidebar in the mobile DOM flow', () => {
    const html = renderToStaticMarkup(
      <TourPdpLayout sidebar={<aside>Booking Sidebar</aside>}>
        <section>Main Content</section>
      </TourPdpLayout>
    );

    expect(html).toContain('order-1 min-w-0');
    expect(html).toContain('tour-detail-sidebar tour-detail-sidebar-offset order-2');
    expect(html.indexOf('Main Content')).toBeLessThan(html.indexOf('Booking Sidebar'));
  });
});
