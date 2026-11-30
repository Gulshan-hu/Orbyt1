import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Avatar } from "./Avatar";
import { Tag } from "./Tag";
import { Button } from "./Button";
import { useToast } from "./Toast";
import { sendConnectionRequest, type OrbytUser } from "@/lib/data";
import { useAuth } from "@/lib/auth";

function MatchOrSuggested({ score }: { score?: number }) {
  if (score != null && score > 0) {
    return (
      <span className="inline-flex items-center gap-1 text-white text-[12px] font-[Proza_Libre]">
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
        </svg>
        {score}% match
      </span>
    );
  }
  return <span className="text-[#A1A1A1] text-[12px] font-[Proza_Libre]">Suggested</span>;
}

export function UserCard({ user, recommended }: { user: OrbytUser; recommended?: boolean }) {
  const [sending, setSending] = useState(false);
  const { show } = useToast();
  const { userId: currentUserId } = useAuth();
  const fullName = `${user.firstName} ${user.lastName}`;

  const handleConnect = async () => {
    if (!currentUserId) return;
    setSending(true);
    try {
      await sendConnectionRequest({
        fromUserId: currentUserId,
        toUserId: user.id,
        projectId: null,
      });
      show("Connection request sent!");
    } catch (error: unknown) {
      console.error("Connection request error:", error);
      const err = error as { message?: string; code?: string };
      if (err?.message?.includes("duplicate") || err?.code === "23505") {
        show("Connection request already sent");
      } else {
        show("Failed to send request");
      }
    } finally {
      setSending(false);
    }
  };

  if (recommended) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        whileHover={{ scale: 1.02, y: -4 }}
        className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-6 w-[300px] flex-shrink-0 snap-start flex flex-col"
      >
        <div className="flex justify-between">
          <span className="bg-[#2A2A2A] text-[#E2E2E2] rounded-[999px] px-3 py-1 text-[11px] font-[Proza_Libre]">
            User
          </span>
          <MatchOrSuggested score={user.matchScore} />
        </div>
        <div className="flex items-center gap-3 mt-4">
          <Avatar name={fullName} size={52} />
          <div className="min-w-0">
            <div className="text-white text-[15px] font-[Unbounded] truncate">{fullName}</div>
            <div className="text-[#A1A1A1] text-[13px] font-[Proza_Libre] truncate">
              {user.university} · {user.major}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3.5">
          {user.skills.slice(0, 5).map((s) => (
            <Tag key={s} small static>
              {s}
            </Tag>
          ))}
        </div>
        <div className="text-[12px] text-[#A1A1A1] font-[Proza_Libre] mt-3.5">
          {user.projectCount} projects
        </div>
        <div className="flex gap-2 mt-auto pt-4">
          <Link to="/profile/$userId" params={{ userId: String(user.id) }} className="flex-1">
            <Button variant="ghost" full className="!text-[13px] !px-3 !py-2.5">
              View Profile
            </Button>
          </Link>
          <Button
            full
            className="flex-1 !text-[13px] !px-3 !py-2.5"
            onClick={handleConnect}
            disabled={sending}
          >
            {sending ? "Sending..." : "Connect →"}
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4 }}
      whileHover={{ scale: 1.02, y: -4 }}
      className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-[16px] p-6 hover:border-[#E2E2E2] transition flex flex-col"
    >
      <div className="flex items-center gap-3">
        <Avatar name={fullName} size={48} />
        <div className="min-w-0">
          <div className="text-white text-[15px] font-[Unbounded] truncate">{fullName}</div>
          <div className="text-[#A1A1A1] text-[13px] font-[Proza_Libre] truncate">
            {user.university} · {user.major}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-3.5">
        {user.skills.map((s) => (
          <Tag key={s} small static>
            {s}
          </Tag>
        ))}
      </div>
      <div className="text-[12px] text-[#A1A1A1] font-[Proza_Libre] mt-4">
        {user.connectionCount} connections · {user.projectCount} projects
      </div>
      <div className="flex gap-2 mt-auto pt-4">
        <Link to="/profile/$userId" params={{ userId: String(user.id) }} className="flex-1">
          <Button variant="ghost" full>
            View Profile
          </Button>
        </Link>
        <Button full onClick={handleConnect} disabled={sending}>
          {sending ? "Sending..." : "Connect"}
        </Button>
      </div>
    </motion.div>
  );
}
