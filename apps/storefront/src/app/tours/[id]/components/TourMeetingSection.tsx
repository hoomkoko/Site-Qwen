'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import { TourSectionShell } from './TourSectionShell';

interface MeetingPoint {
  address: string;
  instructions?: string;
  lat?: number;
  lng?: number;
}

interface PickupArea {
  label?: string | null;
  address?: string | null;
}

interface MeetingInfo {
  pickupAreas?: PickupArea[];
  meetingPoints?: MeetingPoint[];
}

interface TourMeetingSectionProps {
  meetingInfo: MeetingInfo | null | undefined;
  uiText: (key: string, fallback: string) => string;
}

export function TourMeetingSection({ meetingInfo, uiText }: TourMeetingSectionProps) {
  if (!meetingInfo) return null;

  const locations = [
    ...(meetingInfo.meetingPoints ?? []).map((point, index) => ({
      key: `meeting-${index}-${point.address}`,
      title: null,
      address: point.address,
      lat: point.lat,
      lng: point.lng,
    })),
    ...(meetingInfo.pickupAreas ?? [])
      .filter((area) => area.address)
      .map((area, index) => ({
        key: `pickup-${index}-${area.address}`,
        title: area.label ?? null,
        address: area.address!,
        lat: undefined,
        lng: undefined,
      })),
  ].filter((location) => location.address);

  if (!locations.length) return null;

  return (
    <TourSectionShell id="meeting" title={uiText('meeting_point', 'Meeting point')}>
      <div className="border-border max-w-[760px] border-t">
        {locations.map((location) => (
          <a
            key={location.key}
            href={buildGoogleMapsUrl(location.address, location.lat, location.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="border-border hover:bg-card flex items-start gap-3 border-b py-4 transition-colors"
            aria-label={`Open ${location.address} in Google Maps`}
          >
            <MapPin size={18} className="text-marine mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1">
              {location.title ? (
                <span className="text-foreground block text-sm font-bold">{location.title}</span>
              ) : null}
              <span className="text-foreground block text-sm leading-relaxed">
                {location.address}
              </span>
            </span>
            <span className="text-marine shrink-0 text-xs font-bold tracking-[0.08em] uppercase">
              Maps
            </span>
          </a>
        ))}
      </div>
    </TourSectionShell>
  );
}

function buildGoogleMapsUrl(address: string, lat?: number, lng?: number) {
  const query = lat != null && lng != null ? `${lat},${lng}` : address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
