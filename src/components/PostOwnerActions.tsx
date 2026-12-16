"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { PenIcon } from "./Icons";
import PostDeleteButton from "./PostDeleteButton";

interface PostOwnerActionsProps {
  slug: string;
  title: string;
}

/** Owner-only edit/delete controls; visitors never receive these in their UI. */
export default function PostOwnerActions({ slug, title }: PostOwnerActionsProps) {
  const { session } = useAuth();
  if (!session.canEdit) return null;
  return (
    <div className="article-actions">
      <Link className="text-action" href={`/?edit=${encodeURIComponent(slug)}`}>
        <PenIcon />
        <span>编校</span>
      </Link>
      <PostDeleteButton slug={slug} title={title} />
    </div>
  );
}
