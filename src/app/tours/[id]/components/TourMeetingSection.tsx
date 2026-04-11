'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface MeetingPoint {
  address: string;
  instructions?: string;
  lat?: number;
  lng?: number;
}

interface MeetingInfo {
  meetingType?: string;
  pickupDetails?: string;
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

  return (
    <TourSectionShell
      id="meeting"
      title={uiText('meeting_pickup', 'Meeting & pickup')}
      icon={<MapPin size={22} />}
    >
      <div className="border-border bg-muted/30 rounded-2xl border p-5">
        {meetingInfo.meetingType && (
          <div className="text-marine mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <MapPin size={14} /> {humanizeLabel(meetingInfo.meetingType)}
          </div>
        )}
        {meetingInfo.pickupDetails && (
          <p className="text-muted-foreground text-sm">{meetingInfo.pickupDetails}</p>
        )}
        {(meetingInfo.meetingPoints?.length ?? 0) > 0 && (
          <div>
            {(meetingInfo.meetingPoints ?? []).map((mp, i) => (
              <div key={i} className="mt-3">
                <div className="text-foreground font-semibold">{mp.address}</div>
                {mp.instructions && (
                  <div className="text-muted-foreground text-sm">{mp.instructions}</div>
                )}
              </div>
            ))}
            {(meetingInfo.meetingPoints ?? []).some((mp) => mp.lat && mp.lng) && (
              <div className="mt-4 h-[280px] overflow-hidden rounded-xl">{meetingMapNode}</div>
            )}
          </div>
        )}
      </div>
    </TourSectionShell>
  );
}
