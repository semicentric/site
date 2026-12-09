"use client";

import ProjectCard, { type Project } from "./ProjectCard";
import { cardEntranceDelay } from "./entrance";

const PROJECTS: Project[] = [
  {
    name: "Neptune",
    href: "https://neptune.rip",
    image: "/projects/neptune.png",
    mobileImage: "/projects/neptune-mobile.png",
  },
  {
    name: "Palisade",
    href: "https://palisade.rocks",
    image: "/projects/palisade.png",
    mobileImage: "/projects/palisade-mobile.png",
  },
  {
    name: "SRAM",
    href: "https://sram.build",
    image: "/projects/sram.png",
    mobileImage: "/projects/sram-mobile.png",
  },
  { name: "Evanescent" },
];

export default function Projects() {
  return (
    <section
      aria-label="projects"
      className="grid w-full grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 md:max-w-[min(100cqw,calc((100cqh-2.25rem)*3.2+3rem))] md:grid-cols-4"
    >
      {PROJECTS.map((project, i) => (
        <ProjectCard
          key={project.name}
          project={project}
          delay={cardEntranceDelay(i) + (project.image ? 0 : 0.45)}
        />
      ))}
    </section>
  );
}
