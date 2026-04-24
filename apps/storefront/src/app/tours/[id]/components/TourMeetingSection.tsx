'use client';

import React from 'react';
import Image from 'next/image';
import { MapPin } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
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
  note?: string | null;
}

interface MeetingInfo {
  meetingType?: string;
  pickupDetails?: string;
  arrivalGuidance?: string;
  pickupTimingNote?: string;
  pickupConfirmationNote?: string;
  dropoffDetails?: string;
  meetingPointPhotoUrl?: string;
  pickupAreas?: PickupArea[];
  meetingPoints?: MeetingPoint[];
}

interface TourMeetingSectionProps {
  meetingInfo: MeetingInfo | null | undefined;
  meetingMapNode: React.ReactNode;
  uiText: (key: string, fallback: string) => string;
}

export function TourMeetingSection({
  meetingInfo,
  meetingMapNode,
  uiText,
}: TourMeetingSectionProps) {
  if (!meetingInfo) return null;

  const hasPickupAreas = (meetingInfo.pickupAreas?.length ?? 0) > 0;
  const hasMeetingPoints = (meetingInfo.meetingPoints?.length ?? 0) > 0;
  const hasMap = (meetingInfo.meetingPoints ?? []).some((mp) => mp.lat != null && mp.lng != null);

  return (
    <TourSectionShell
      id="meeting"
      title={uiText('meeting_pickup', 'Meeting & pickup')}
      icon={<MapPin size={22} />}
    >
      <div className="border-border bg-muted/30 rounded-lg border p-4">
        {meetingInfo.meetingType ? (
          <div className="text-marine mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <MapPin size={14} /> {humanizeLabel(meetingInfo.meetingType)}
          </div>
        ) : null}
        {meetingInfo.pickupDetails ? (
          <p className="text-muted-foreground text-sm">{meetingInfo.pickupDetails}</p>
        ) : null}
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <OperationalLine label="Arrival" value={meetingInfo.arrivalGuidance} />
          <OperationalLine label="Pickup timing" value={meetingInfo.pickupTimingNote} />
          <OperationalLine label="Pickup confirmation" value={meetingInfo.pickupConfirmationNote} />
          <OperationalLine label="Drop-off" value={meetingInfo.dropoffDetails} />
        </div>
        {meetingInfo.meetingPointPhotoUrl ? (
          <Image
            src={meetingInfo.meetingPointPhotoUrl}
            alt="Meeting point"
            width={960}
            height={540}
            className="mt-4 max-h-72 w-full rounded-lg object-cover"
            unoptimized
          />
        ) : null}
        {hasPickupAreas ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(meetingInfo.pickupAreas ?? []).map((area, index) => (
              <div
                key={`${area.label ?? area.address ?? index}`}
                className="border-border bg-card rounded-lg border p-3"
              >
                {area.label ? (
                  <div className="text-foreground font-semibold">{area.label}</div>
                ) : null}
                {area.address ? (
                  <div className="text-muted-foreground text-sm">{area.address}</div>
                ) : null}
                {area.note ? (
                  <div className="text-muted-foreground text-sm">{area.note}</div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
        {hasMeetingPoints ? (
          <div>
            {(meetingInfo.meetingPoints ?? []).map((mp, i) => (
              <div key={i} className="border-border bg-card mt-3 rounded-lg border p-3">
                <div className="text-foreground font-semibold">{mp.address}</div>
                {mp.instructions ? (
                  <div className="text-muted-foreground text-sm">{mp.instructions}</div>
                ) : null}
              </div>
            ))}
            {hasMap ? (
              <div className="mt-4 h-[280px] overflow-hidden rounded-lg">{meetingMapNode}</div>
            ) : null}
          </div>
        ) : null}
      </div>
    </TourSectionShell>
  );
}

function OperationalLine({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="border-border bg-card rounded-lg border px-3 py-2">
      <span className="text-muted-foreground block text-xs font-semibold">{label}</span>
      <span className="text-foreground font-medium">{value}</span>
    </div>
  );
}
