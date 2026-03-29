import { HomePageShell } from './home/components/HomePageShell';
import { getHomepageData } from './home/homepage-data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const data = await getHomepageData();
  return <HomePageShell data={data} />;
}
