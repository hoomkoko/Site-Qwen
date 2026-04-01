'use client';

import { DollarSign, TrendingUp, MessageSquare, UserPlus, FileCheck, Mail } from 'lucide-react';
import StatCard from './StatCard';

interface DashboardStatsProps {
  totalRevenue: string;
  bookingsCount: number;
  reviewsCount: number;
  usersCount: number;
  publishedCount: number;
  subscribersCount: number;
}

export default function DashboardStats({
  totalRevenue,
  bookingsCount,
  reviewsCount,
  usersCount,
  publishedCount,
  subscribersCount,
}: DashboardStatsProps) {
  return (
    <div className="stats-grid">
      <StatCard icon={<DollarSign />} label="Total Revenue" value={totalRevenue} />
      <StatCard icon={<TrendingUp />} label="Total Bookings" value={String(bookingsCount)} />
      <StatCard icon={<MessageSquare />} label="Reviews" value={String(reviewsCount)} />
      <StatCard icon={<UserPlus />} label="Users" value={String(usersCount)} />
      <StatCard icon={<FileCheck />} label="Published" value={String(publishedCount)} />
      <StatCard icon={<Mail />} label="Subscribers" value={String(subscribersCount)} />
    </div>
  );
}
