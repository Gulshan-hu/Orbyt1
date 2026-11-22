import { useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Textarea } from "./Input";
import { submitProjectReview } from "@/lib/data";
import { useToast } from "./Toast";

export function ProjectReviewModal({
  open,
  onClose,
  projectId,
  projectName,
  reviewerId,
}: {
  open: boolean;
  onClose: () => void;
  projectId: number;
  projectName: string;
  reviewerId: number;
}) {
  const { show } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [stars, setStars] = useState(0);
  const [reviewText, setReviewText] = useState("");

  const handleSubmit = async () => {
    if (!stars) {
      show("Please choose a star rating");
      return;
    }

    setSubmitting(true);
    try {
      await submitProjectReview(projectId, reviewerId, stars, reviewText.trim());
      show("Review submitted successfully!");
      setStars(0);
      setReviewText("");
      onClose();
    } catch (error: unknown) {
      const err = error as { message?: string; code?: string };
      if (err.code === "23505") {
        show("You've already reviewed this project");
      } else {
        show("Failed to submit review");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <h2 className="text-white text-[24px] mb-2">Review Project</h2>
      <p className="text-[#A1A1A1] text-[14px] font-[Proza_Libre] mb-6">
        Share your thoughts about <span className="text-white">{projectName}</span>
      </p>

      <p className="text-white text-[14px] font-[Proza_Libre] mb-2">Your Rating</p>
      <div className="flex gap-1.5 mb-6">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setStars(n)}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            className={`text-[28px] leading-none transition ${n <= stars ? "text-white" : "text-[#2A2A2A] hover:text-[#A1A1A1]"}`}
          >
            ★
          </button>
        ))}
      </div>

      <div>
        <p className="text-white text-[14px] font-[Proza_Libre] mb-2">Your Review (optional)</p>
        <Textarea
          rows={6}
          placeholder="What did you think of this project? How was your experience testing it?"
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          maxLength={1000}
        />
        <p className="text-right text-[11px] text-[#A1A1A1] mt-1 font-[Proza_Libre]">
          {reviewText.length}/1000
        </p>
      </div>

      <div className="flex gap-2 mt-6">
        <Button variant="ghost" full onClick={onClose}>
          Cancel
        </Button>
        <Button full onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Review"}
        </Button>
      </div>
    </Modal>
  );
}
