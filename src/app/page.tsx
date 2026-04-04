import '@/styles/home.css';
import { HomePageShell } from './home/components/HomePageShell';
import { getHomepageData } from './home/homepage-data';

export const revalidate = 300; // Re-generate at most every 5 minutes

export default async function HomePage() {
  const data = await getHomepageData();
  return <HomePageShell data={data} />;
}
