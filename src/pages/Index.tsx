import { useEffect, useState } from "react";
import PortfolioHeader from "@/components/PortfolioHeader";
import PortfolioTile from "@/components/PortfolioTile";

interface Project {
  id: string;
  title: string;
  thumbnail: string;
  video: string;
  nolink?: boolean;
  directlink?: string;
}

interface PortfolioData {
  artist: { name: string; tagline: string };
  navigation: { label: string; href: string }[];
  projects: Project[];
}

const Index = () => {
  const [data, setData] = useState<PortfolioData | null>(null);

  useEffect(() => {
    fetch("/data/portfolio.json")
      .then((res) => res.json())
      .then(setData);
  }, []);

  if (!data) return null;

  return (
    <div className="min-h-screen bg-background">
      <PortfolioHeader name={data.artist.name} navigation={data.navigation} />
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
          {data.projects.map((project) => (
            <PortfolioTile
              key={project.id}
              id={project.id}
              title={project.title}
              thumbnail={project.thumbnail}
              video={project.video}
              nolink={project.nolink}
              directlink={project.directlink}
            />
          ))}
        </div>
      </main>
      <div className="flex justify-center py-4">
        <a href="https://drflo.de/datenschutzerklaerung/" className="text-center">
          <p>Impressum</p>
        </a>
      </div>
    </div>
  );
};

export default Index;
