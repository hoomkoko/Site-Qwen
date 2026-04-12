import '@/styles/home.css';
import { HomePageShell } from './home/components/HomePageShell';
import { getHomepageData } from './home/homepage-data';

export const revalidate = 60; // Re-generate at most every 60 seconds

export default async function HomePage() {
  const data = await getHomepageData();
  return <HomePageShell data={data} />;
}
