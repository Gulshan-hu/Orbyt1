import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Tag } from "@/components/Tag";
import { ProjectReviewModal } from "@/components/ProjectReviewModal";
import { ShowAllList } from "@/components/ShowAllList";
import {
  fetchCompletedProjects,
  fetchProjectReviews,
  type OrbytProjectReview,
  type OrbytShowcaseProject,
} from "@/lib/data";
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
  const visibleSkills = skills.slice(0, 4);
  const extraSkillCount = skills.length - visibleSkills.length;

  const [showReviews, setShowReviews] = useState(false);
  const [reviews, setReviews] = useState<OrbytProjectReview[] | null>(null);

  const toggleReviews = async () => {
    if (!showReviews && reviews === null) {
      setReviews(await fetchProjectReviews(project.id));
    }
    setShowReviews((v) => !v);
  };

  return (
    <div className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-6 min-h-[340px] hover:border-[#E2E2E2] transition flex flex-col">
      <h3 className="text-white text-[17px]">{project.title}</h3>
      <p className="text-[#A1A1A1] text-[14px] font-[Proza_Libre] mt-2 leading-[1.6] line-clamp-2">
        {project.description}
      </p>
      <div className="flex flex-nowrap items-center gap-1.5 mt-4 overflow-hidden">
        {visibleSkills.map((s) => (
          <Tag key={s} small static>
            {s}
          </Tag>
        ))}
        {extraSkillCount > 0 && (
          <span className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] flex-shrink-0">
            +{extraSkillCount}
          </span>
        )}
      </div>
      <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-3 line-clamp-2">
        Team: <span className="text-white">{project.teamMembersText || project.captainName}</span>
      </p>
      {project.avgReview != null && (
        <button
          type="button"
          onClick={toggleReviews}
          className="inline-flex items-center gap-1 text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-1 underline-offset-2 hover:underline"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2z" />
          </svg>
          {project.avgReview.toFixed(1)} average review · {showReviews ? "hide" : "show"} reviews
        </button>
      )}
      {showReviews && (
        <div className="mt-2">
          {reviews === null ? (
            <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre]">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre]">No reviews yet.</p>
          ) : (
            <ShowAllList
              items={reviews}
              visibleCount={3}
              itemLabel="reviews"
              getKey={(r) => r.id}
              listClassName="flex flex-col gap-2"
              renderItem={(r) => (
                <div className="border border-[#2A2A2A] rounded-[16px] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-white text-[12px] font-[Proza_Libre]">
                      {r.reviewerName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#A1A1A1] text-[12px] font-[Proza_Libre]">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2z" />
                      </svg>
                      {r.stars}
                    </span>
                  </div>
                  {r.comment && (
                    <p className="text-[#A1A1A1] text-[12px] font-[Proza_Libre] mt-1">
                      {r.comment}
                    </p>
                  )}
                </div>
              )}
            />
          )}
        </div>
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
      <div className="mt-auto pt-4">
        <Button full variant="ghost" onClick={onReview}>
          Write a Review
        </Button>
      </div>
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
          <div className="grid items-start grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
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
