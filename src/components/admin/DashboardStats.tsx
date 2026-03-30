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
      <StatCard icon={<DollarSign />} label="Total Revenue" value={totalRevenue} color="purple" />
      <StatCard icon={<TrendingUp />} label="Total Bookings" value={String(bookingsCount)} color="blue" />
      <StatCard icon={<MessageSquare />} label="Reviews" value={String(reviewsCount)} color="orange" />
      <StatCard icon={<UserPlus />} label="Users" value={String(usersCount)} color="green" />
      <StatCard icon={<FileCheck />} label="Published" value={String(publishedCount)} color="purple" />
      <StatCard icon={<Mail />} label="Subscribers" value={String(subscribersCount)} color="blue" />
    </div>
  );
}
