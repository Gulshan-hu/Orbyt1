import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Tag } from "@/components/Tag";
import { ProjectReviewModal } from "@/components/ProjectReviewModal";
import { fetchCompletedProjects, type OrbytShowcaseProject } from "@/lib/data";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/showcase")({ component: Showcase });

function ShowcaseCard({
  project,
  onReview,
}: {
  project: OrbytShowcaseProject;
  onReview: () => void;
}) {
  const skills = project.skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-6 hover:border-[#E2E2E2] transition">
      <h3 className="text-white text-[17px]">{project.title}</h3>
      <p className="text-[#A1A1A1] text-[14px] font-[Proza_Libre] mt-2 leading-[1.6] line-clamp-3">
        {project.description}
      </p>
      <div className="border-t border-[#2A2A2A] my-4" />
      <div className="flex flex-wrap gap-1.5">
        {skills.map((s) => (
          <Tag key={s} small static>
            {s}
          </Tag>
        ))}
      </div>
      <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-3">
        Team: <span className="text-white">{project.teamMembersText || project.captainName}</span>
      </p>
      {project.avgReview != null && (
        <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-1">
          ★ {project.avgReview.toFixed(1)} average review
        </p>
      )}
      {project.link && (
        <a
          href={project.link}
          target="_blank"
          rel="noreferrer"
          className="text-white text-[12px] font-[Proza_Libre] underline break-all mt-2 block"
        >
          {project.link}
        </a>
      )}
      <Button full variant="ghost" className="mt-4" onClick={onReview}>
        Write a Review
      </Button>
    </div>
  );
}

function Showcase() {
  const { userId } = useAuth();
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<OrbytShowcaseProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<OrbytShowcaseProject | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    const completed = await fetchCompletedProjects();
    setProjects(completed);
    setLoading(false);
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
  });

  const handleReview = (project: OrbytShowcaseProject) => {
    setSelectedProject(project);
    setReviewModalOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-white text-[32px] font-[Unbounded] mb-2">Project Showcase</h1>
          <p className="text-[#A1A1A1] text-[15px] font-[Proza_Libre]">
            Explore completed projects from the community. Test them out and leave reviews!
          </p>
        </div>

        <Input
          placeholder="Search completed projects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-[#A1A1A1] font-[Proza_Libre]">Loading projects...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#A1A1A1] text-[16px] font-[Proza_Libre]">
              {search ? "No projects match your search." : "No completed projects yet."}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((p) => (
              <ShowcaseCard key={p.id} project={p} onReview={() => handleReview(p)} />
            ))}
          </div>
        )}
      </div>

      {selectedProject && userId != null && (
        <ProjectReviewModal
          open={reviewModalOpen}
          onClose={() => {
            setReviewModalOpen(false);
            setSelectedProject(null);
            loadProjects();
          }}
          projectId={selectedProject.id}
          projectName={selectedProject.title}
          reviewerId={userId}
        />
      )}
    </DashboardLayout>
  );
}
