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
  const hasMap = (meetingInfo.meetingPoints ?? []).some((mp) => mp.lat && mp.lng);

  return (
    <TourSectionShell
      id="meeting"
      title={uiText('meeting_pickup', 'Meeting & pickup')}
      icon={<MapPin size={22} />}
    >
      <div className="border-border bg-muted/30 rounded-2xl border p-5">
        {meetingInfo.meetingType ? (
          <div className="text-marine mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <MapPin size={14} /> {humanizeLabel(meetingInfo.meetingType)}
          </div>
        ) : null}
        {meetingInfo.pickupDetails ? (
          <p className="text-muted-foreground text-sm">{meetingInfo.pickupDetails}</p>
        ) : null}
        {meetingInfo.arrivalGuidance ? (
          <p className="text-foreground mt-3 text-sm font-medium">
            Arrival: {meetingInfo.arrivalGuidance}
          </p>
        ) : null}
        {meetingInfo.pickupTimingNote ? (
          <p className="text-muted-foreground mt-2 text-sm">
            Pickup timing: {meetingInfo.pickupTimingNote}
          </p>
        ) : null}
        {meetingInfo.pickupConfirmationNote ? (
          <p className="text-muted-foreground mt-2 text-sm">
            Pickup confirmation: {meetingInfo.pickupConfirmationNote}
          </p>
        ) : null}
        {meetingInfo.dropoffDetails ? (
          <p className="text-muted-foreground mt-2 text-sm">
            Drop-off: {meetingInfo.dropoffDetails}
          </p>
        ) : null}
        {meetingInfo.meetingPointPhotoUrl ? (
          <Image
            src={meetingInfo.meetingPointPhotoUrl}
            alt="Meeting point"
            width={960}
            height={540}
            className="mt-4 max-h-72 w-full rounded-xl object-cover"
            unoptimized
          />
        ) : null}
        {hasPickupAreas ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(meetingInfo.pickupAreas ?? []).map((area, index) => (
              <div
                key={`${area.label ?? area.address ?? index}`}
                className="bg-card rounded-xl p-3"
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
              <div key={i} className="mt-3">
                <div className="text-foreground font-semibold">{mp.address}</div>
                {mp.instructions ? (
                  <div className="text-muted-foreground text-sm">{mp.instructions}</div>
                ) : null}
              </div>
            ))}
            {hasMap ? (
              <div className="mt-4 h-[280px] overflow-hidden rounded-xl">{meetingMapNode}</div>
            ) : null}
          </div>
        ) : null}
      </div>
    </TourSectionShell>
  );
}
