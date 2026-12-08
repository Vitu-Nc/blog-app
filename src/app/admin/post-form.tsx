"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { FormEvent } from "react";
import {
  autosavePost,
  createPost,
  deletePost,
  updatePost,
} from "@/app/admin/actions";
import { MarkdownPreview } from "@/app/admin/markdown-preview";
import {
  createDraftAutosaveFormData,
  createSingleFlight,
  shouldSkipAutosaveForTitle,
} from "@/lib/post-autosave";
import { wrapMarkdownSelection } from "@/lib/markdown-formatting";
import type { AutosaveActionState } from "@/lib/post-autosave";
import type { PostActionState } from "@/lib/post-validation";
import { isPostSlugLocked } from "@/lib/post-slug-lock";

type PostFormValues = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  publishedAt: Date | null;
  firstPublishedAt: Date | null;
  updatedAt: Date;
};

type PostFormProps = {
  post?: PostFormValues;
};

type DeletePostFormProps = {
  postId: string;
  separated?: boolean;
};

const initialPostActionState: PostActionState = {
  fieldErrors: {},
  message: null,
};

function suggestSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toLocalDateTime(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function subscribeToNothing() {
  return () => {};
}

function FieldErrors({ errors, id }: { errors?: string[]; id: string }) {
  if (!errors?.length) return null;

  return (
    <ul id={id} className="text-sm text-red-700" aria-live="polite">
      {errors.map((error) => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );
}

type AutosaveStatus = {
  kind: "unsaved" | "saving" | "saved" | "error";
  message: string;
};

type MarkdownCommand =
  "bold" | "italic" | "heading" | "link" | "bullets" | "numbered" | "quote";

export function PostForm({ post }: PostFormProps) {
  const [currentPostId, setCurrentPostId] = useState(post?.id ?? null);
  const action = currentPostId
    ? updatePost.bind(null, currentPostId)
    : createPost;
  const [state, formAction, pending] = useActionState(
    action,
    initialPostActionState,
  );
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(false);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus | null>(
    null,
  );
  const [autosaveResponse, setAutosaveResponse] =
    useState<AutosaveActionState | null>(null);
  const [autosaveTick, setAutosaveTick] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const revisionRef = useRef(0);
  const dirtyRef = useRef(false);
  const retryAfterSaveRef = useRef(false);
  const manualSubmitRef = useRef(false);
  const autosaveTimerRef = useRef<number | null>(null);
  const autosaveFlightRef = useRef<ReturnType<
    typeof createSingleFlight<AutosaveActionState>
  > | null>(null);
  if (autosaveFlightRef.current === null) {
    autosaveFlightRef.current = createSingleFlight<AutosaveActionState>();
  }
  const [scheduledLocal, setScheduledLocal] = useState<string | null>(null);
  const browserScheduledLocal = useSyncExternalStore(
    subscribeToNothing,
    () =>
      post?.publishedAt ? toLocalDateTime(post.publishedAt.toISOString()) : "",
    () => "",
  );
  const scheduledValue = scheduledLocal ?? browserScheduledLocal;
  const [scheduledIso, setScheduledIso] = useState(
    post?.publishedAt?.toISOString() ?? "",
  );
  const slugLocked = post
    ? isPostSlugLocked(post.firstPublishedAt, post.publishedAt)
    : false;
  const autosaveEnabled = !post || post.publishedAt === null;
  const errors = {
    ...state.fieldErrors,
    ...autosaveResponse?.fieldErrors,
  };

  function markChanged() {
    manualSubmitRef.current = false;
    dirtyRef.current = true;
    revisionRef.current += 1;
    setHasUnsavedChanges(true);
    setAutosaveResponse(null);
    if (autosaveEnabled) {
      setAutosaveStatus({
        kind: "unsaved",
        message: "Unsaved draft changes.",
      });
    }
  }

  function handleTitleChange(value: string) {
    markChanged();
    setTitle(value);
    if (!slugEdited && !slugLocked) {
      setSlug(suggestSlug(value));
    }
  }

  function handleScheduledChange(value: string) {
    markChanged();
    setScheduledLocal(value);
    const date = new Date(value);
    setScheduledIso(
      value && !Number.isNaN(date.getTime()) ? date.toISOString() : "",
    );
  }

  function insertMarkdown(command: MarkdownCommand) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.slice(start, end);
    let before = content.slice(0, start);
    const after = content.slice(end);
    let selectionStart = start;
    let selectionEnd = end;

    if (command === "bold" || command === "italic" || command === "link") {
      if (command === "link") {
        const text = selected || "link text";
        const replacement = `[${text}](https://)`;
        setContent(`${before}${replacement}${after}`);
        selectionStart = start + 1;
        selectionEnd = selectionStart + text.length;
      } else {
        const wrapped = wrapMarkdownSelection(
          content,
          start,
          end,
          command === "bold" ? "**" : "*",
          command === "bold" ? "bold text" : "italic text",
        );
        setContent(wrapped.value);
        selectionStart = wrapped.selectionStart;
        selectionEnd = wrapped.selectionEnd;
      }
      markChanged();
    } else {
      const prefix =
        command === "heading"
          ? "## "
          : command === "bullets"
            ? "- "
            : command === "numbered"
              ? "1. "
              : "> ";
      const lineStart = before.lastIndexOf("\n") + 1;
      before = `${before.slice(0, lineStart)}${prefix}${before.slice(lineStart)}`;
      setContent(`${before}${after}`);
      markChanged();
      selectionStart = start + prefix.length;
      selectionEnd = end + prefix.length;
    }

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [autosaveEnabled, hasUnsavedChanges]);

  useEffect(() => {
    if (
      !hasUnsavedChanges ||
      !autosaveEnabled ||
      !dirtyRef.current ||
      manualSubmitRef.current
    ) {
      return;
    }
    if (shouldSkipAutosaveForTitle(title)) return;

    const revision = revisionRef.current;
    const timeout = window.setTimeout(() => {
      autosaveTimerRef.current = null;
      if (manualSubmitRef.current) return;

      const singleFlight = autosaveFlightRef.current;
      if (!singleFlight || singleFlight.isRunning()) {
        retryAfterSaveRef.current = true;
        return;
      }

      const submittedFormData = new FormData();
      submittedFormData.set("title", title);
      submittedFormData.set("slug", slug);
      submittedFormData.set("excerpt", excerpt);
      submittedFormData.set("content", content);
      const draftFormData = createDraftAutosaveFormData(submittedFormData);
      setAutosaveStatus({ kind: "saving", message: "Saving…" });

      void singleFlight
        .run(() => autosavePost(currentPostId, draftFormData))
        .then((result) => {
          if (result.postId && result.postId !== currentPostId) {
            setCurrentPostId(result.postId);
            window.history.replaceState(
              null,
              "",
              `/admin/${encodeURIComponent(result.postId)}`,
            );
          }

          if (revisionRef.current !== revision) return;
          setAutosaveResponse(result);
          if (result.status === "saved") {
            dirtyRef.current = false;
            setHasUnsavedChanges(false);
            const time = result.savedAt
              ? new Date(result.savedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            setAutosaveStatus({
              kind: "saved",
              message: `Saved at ${time}`,
            });
          } else {
            setAutosaveStatus({
              kind: "error",
              message:
                result.message ??
                "Could not save draft. Your changes are still here.",
            });
          }
        })
        .catch(() => {
          if (revisionRef.current === revision) {
            setAutosaveStatus({
              kind: "error",
              message: "Could not save draft. Your changes are still here.",
            });
          }
        })
        .finally(() => {
          if (retryAfterSaveRef.current || revisionRef.current !== revision) {
            retryAfterSaveRef.current = false;
            setAutosaveTick((tick) => tick + 1);
          }
        });
    }, 3000);
    autosaveTimerRef.current = timeout;

    return () => {
      window.clearTimeout(timeout);
      if (autosaveTimerRef.current === timeout) {
        autosaveTimerRef.current = null;
      }
    };
  }, [
    autosaveEnabled,
    autosaveTick,
    content,
    currentPostId,
    excerpt,
    hasUnsavedChanges,
    slug,
    title,
  ]);

  useEffect(() => {
    if (!pending && manualSubmitRef.current) {
      manualSubmitRef.current = false;
      if (dirtyRef.current) {
        setAutosaveTick((tick) => tick + 1);
      }
    }
  }, [pending]);

  const deletablePostId = post?.id ?? currentPostId;
  const autosaveMessage =
    hasUnsavedChanges && shouldSkipAutosaveForTitle(title)
      ? "Add a title to autosave this draft."
      : autosaveStatus?.message;

  return (
    <div className="mt-8 space-y-8">
      <form
        action={formAction}
        className="min-w-0 space-y-6"
        onSubmit={() => {
          manualSubmitRef.current = true;
          if (autosaveTimerRef.current !== null) {
            window.clearTimeout(autosaveTimerRef.current);
            autosaveTimerRef.current = null;
          }
          retryAfterSaveRef.current = false;
        }}
      >
        <div className="space-y-2">
          <label htmlFor="title" className="block font-medium">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            maxLength={200}
            required
            value={title}
            onChange={(event) => handleTitleChange(event.currentTarget.value)}
            aria-invalid={Boolean(errors.title?.length)}
            aria-describedby={errors.title?.length ? "title-errors" : undefined}
            className="border-border bg-bg text-fg min-h-12 w-full rounded-md border px-3 py-2 text-base"
          />
          <FieldErrors id="title-errors" errors={errors.title} />
        </div>

        <div className="space-y-2">
          <label htmlFor="slug" className="block font-medium">
            Slug
          </label>
          <div className="text-muted border-border flex min-h-12 min-w-0 items-center rounded-md border">
            <span className="shrink-0 pl-3">/blog/</span>
            <input
              id="slug"
              name="slug"
              type="text"
              maxLength={180}
              required
              readOnly={slugLocked}
              value={slug}
              onChange={(event) => {
                markChanged();
                setSlugEdited(true);
                setSlug(event.currentTarget.value);
              }}
              aria-invalid={Boolean(errors.slug?.length)}
              aria-describedby={errors.slug?.length ? "slug-errors" : undefined}
              className="text-fg min-h-12 min-w-0 flex-1 bg-transparent px-2 py-2 text-base read-only:opacity-70"
            />
          </div>
          {slugLocked && (
            <p className="text-muted text-sm">
              The slug is locked because this post has been scheduled or
              published.
            </p>
          )}
          <FieldErrors id="slug-errors" errors={errors.slug} />
        </div>

        <div className="space-y-2">
          <label htmlFor="excerpt" className="block font-medium">
            Excerpt
          </label>
          <textarea
            id="excerpt"
            name="excerpt"
            maxLength={500}
            required
            rows={3}
            value={excerpt}
            onChange={(event) => {
              markChanged();
              setExcerpt(event.currentTarget.value);
            }}
            aria-invalid={Boolean(errors.excerpt?.length)}
            aria-describedby={
              errors.excerpt?.length ? "excerpt-errors" : undefined
            }
            className="border-border bg-bg text-fg min-h-24 w-full rounded-md border px-3 py-2 text-base"
          />
          <FieldErrors id="excerpt-errors" errors={errors.excerpt} />
        </div>

        <div className="min-w-0 space-y-2">
          <label
            id="content-label"
            htmlFor="content"
            className="block font-medium"
          >
            Content (Markdown)
          </label>
          <div
            role="tablist"
            aria-label="Content editor mode"
            className="border-border flex w-full rounded-md border p-1"
          >
            <button
              id="write-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === "write"}
              aria-controls="write-panel"
              onClick={() => setActiveTab("write")}
              className={`min-h-11 min-w-0 flex-1 rounded px-4 text-base font-medium ${
                activeTab === "write" ? "bg-fg text-bg" : "text-fg"
              }`}
            >
              Write
            </button>
            <button
              id="preview-tab"
              type="button"
              role="tab"
              aria-selected={activeTab === "preview"}
              aria-controls="preview-panel"
              onClick={() => setActiveTab("preview")}
              className={`min-h-11 min-w-0 flex-1 rounded px-4 text-base font-medium ${
                activeTab === "preview" ? "bg-fg text-bg" : "text-fg"
              }`}
            >
              Preview
            </button>
          </div>
          {activeTab === "write" ? (
            <div
              id="write-panel"
              role="tabpanel"
              aria-labelledby="write-tab"
              className="min-w-0 space-y-2"
            >
              <div
                role="toolbar"
                aria-label="Markdown formatting"
                className="flex flex-wrap gap-2"
              >
                {(
                  [
                    ["bold", "Bold"],
                    ["italic", "Italic"],
                    ["heading", "Heading"],
                    ["link", "Link"],
                    ["bullets", "Bulleted list"],
                    ["numbered", "Numbered list"],
                    ["quote", "Quote"],
                  ] as const
                ).map(([command, label]) => (
                  <button
                    key={command}
                    type="button"
                    aria-label={label}
                    title={label}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => insertMarkdown(command)}
                    className="border-border bg-bg text-fg min-h-11 min-w-11 shrink-0 rounded-md border px-3 text-base font-medium"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                id="content"
                name="content"
                maxLength={100_000}
                rows={16}
                value={content}
                onChange={(event) => {
                  markChanged();
                  setContent(event.currentTarget.value);
                }}
                aria-invalid={Boolean(errors.content?.length)}
                aria-describedby={
                  errors.content?.length ? "content-errors" : undefined
                }
                className="border-border bg-bg text-fg min-h-[50vh] w-full min-w-0 resize-y rounded-md border px-3 py-3 font-mono text-base leading-7"
              />
            </div>
          ) : (
            <div
              id="preview-panel"
              role="tabpanel"
              aria-labelledby="preview-tab"
              className="min-w-0"
            >
              <input type="hidden" name="content" value={content} />
              <MarkdownPreview content={content} />
            </div>
          )}
          <FieldErrors id="content-errors" errors={errors.content} />
        </div>

        <div className="space-y-2">
          <label htmlFor="scheduled-at" className="block font-medium">
            Schedule for
          </label>
          <input
            id="scheduled-at"
            type="datetime-local"
            value={scheduledValue}
            onChange={(event) =>
              handleScheduledChange(event.currentTarget.value)
            }
            aria-invalid={Boolean(errors.publishedAt?.length)}
            aria-describedby={
              errors.publishedAt?.length ? "published-at-errors" : undefined
            }
            className="border-border bg-bg text-fg min-h-12 w-full rounded-md border px-3 py-2 text-base"
          />
          <input type="hidden" name="publishedAt" value={scheduledIso} />
          <FieldErrors id="published-at-errors" errors={errors.publishedAt} />
          <p className="text-muted text-sm">
            The selected local time is converted to an ISO timestamp before it
            is sent.
          </p>
        </div>

        {state.message && (
          <p className="text-sm" role="status">
            {state.message}
          </p>
        )}

        {autosaveEnabled && autosaveMessage && (
          <p
            className="text-muted min-h-6 text-sm"
            role="status"
            aria-live="polite"
          >
            {autosaveMessage}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="submit"
            name="intent"
            value="draft"
            disabled={pending || autosaveStatus?.kind === "saving"}
            className="bg-fg text-bg min-h-12 w-full rounded-md px-5 py-3 font-medium disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Saving…" : "Save draft"}
          </button>
          <button
            type="submit"
            name="intent"
            value="publish"
            disabled={pending || autosaveStatus?.kind === "saving"}
            className="border-border min-h-12 w-full rounded-md border px-5 py-3 font-medium disabled:opacity-60 sm:w-auto"
          >
            Publish now
          </button>
          <button
            type="submit"
            name="intent"
            value="schedule"
            disabled={pending || autosaveStatus?.kind === "saving"}
            className="border-border min-h-12 w-full rounded-md border px-5 py-3 font-medium disabled:opacity-60 sm:w-auto"
          >
            Schedule
          </button>
          <Link
            href="/admin"
            className="border-border flex min-h-12 w-full items-center justify-center rounded-md border px-5 py-3 text-center font-medium sm:w-auto"
          >
            Cancel
          </Link>
        </div>
      </form>

      {deletablePostId && <DeletePostForm postId={deletablePostId} separated />}
    </div>
  );
}

export function DeletePostForm({
  postId,
  separated = false,
}: DeletePostFormProps) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Delete this post? This action cannot be undone.")) {
      event.preventDefault();
    }
  }

  return (
    <form
      action={deletePost.bind(null, postId)}
      onSubmit={confirmDelete}
      className={separated ? "border-border border-t pt-6" : "w-full sm:w-auto"}
    >
      <input type="hidden" name="confirmDelete" value="delete" />
      <button
        type="submit"
        className="min-h-12 w-full rounded-md border border-red-700 px-5 py-3 font-medium text-red-700 sm:w-auto"
      >
        Delete
      </button>
    </form>
  );
}
