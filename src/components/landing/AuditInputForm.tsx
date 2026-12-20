"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createAuditScan, isBackendConfigured } from "@/lib/api/client";
import { validateGitHubRepo, validateWebsiteUrl } from "@/lib/validation";

const SAMPLE_TARGET = {
  repo: "https://github.com/acme-labs/pulseboard-saas",
  url: "https://pulseboard-demo.vercel.app",
};

interface AuditInputFormProps {
  targetRoute?: "/scan" | "/dashboard";
  initialRepo?: string;
  initialUrl?: string;
  title?: string;
  submitLabel?: string;
  compact?: boolean;
}

export function AuditInputForm({
  targetRoute = "/scan",
  initialRepo = "",
  initialUrl = "",
  title = "Audit target",
  submitLabel = "Run demo audit",
  compact = false,
}: AuditInputFormProps) {
  const router = useRouter();
  const [repoInput, setRepoInput] = React.useState(initialRepo);
  const [websiteInput, setWebsiteInput] = React.useState(initialUrl);
  const [repoError, setRepoError] = React.useState<string | null>(null);
  const [websiteError, setWebsiteError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const backendLive = isBackendConfigured();

  function handleFillSample() {
    setRepoInput(SAMPLE_TARGET.repo);
    setWebsiteInput(SAMPLE_TARGET.url);
    setRepoError(null);
    setWebsiteError(null);
    setStatusMessage(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);

    const repoResult = validateGitHubRepo(repoInput);
    const urlResult = validateWebsiteUrl(websiteInput);

    setRepoError(
      repoResult.valid ? null : (repoResult.error ?? "Invalid repository")
    );
    setWebsiteError(
      urlResult.valid ? null : (urlResult.error ?? "Invalid website URL")
    );

    if (!repoResult.valid || !urlResult.valid) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await createAuditScan({
        repoUrl: repoResult.normalized!,
        websiteUrl: urlResult.normalized!,
      });

      const params = new URLSearchParams({
        repo: repoResult.normalized!,
        url: urlResult.normalized!,
        mode: response.source,
        ...(response.source === "api" ? { scanId: response.scanId } : {}),
      });

      router.push(`${targetRoute}?${params.toString()}`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Unable to start audit request."
      );
      setSubmitting(false);
    }
  }

  return (
    <div
      id="audit-form"
      className={`vercel-card ${compact ? "p-4 sm:p-5" : "p-5"}`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#00000014] pb-3">
        <span className="text-[14px] font-medium text-[#171717]">{title}</span>

        <button
          type="button"
          onClick={handleFillSample}
          className="inline-flex min-h-[32px] items-center rounded-[6px] bg-[#FFFFFF] px-2.5 text-[14px] font-medium text-[#171717] shadow-[0_0_0_1px_rgb(235,235,235)] transition-colors duration-150 hover:bg-[#F2F2F2] cursor-pointer vibe-focus"
        >
          Fill sample
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 text-left">
            <label
              htmlFor={`${targetRoute}-github-repo-input`}
              className="block text-[14px] font-medium text-[#171717]"
            >
              GitHub repository
            </label>
            <Input
              id={`${targetRoute}-github-repo-input`}
              value={repoInput}
              onChange={(e) => {
                setRepoInput(e.target.value);
                if (repoError) setRepoError(null);
              }}
              placeholder="owner/repo or https://github.com/owner/repo"
              hasError={Boolean(repoError)}
              aria-invalid={Boolean(repoError)}
              aria-describedby={
                repoError ? `${targetRoute}-repo-error` : undefined
              }
            />
            {repoError && (
              <p
                id={`${targetRoute}-repo-error`}
                role="alert"
                className="flex items-center gap-1.5 text-[13px] text-[#912018]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{repoError}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5 text-left">
            <label
              htmlFor={`${targetRoute}-website-url-input`}
              className="block text-[14px] font-medium text-[#171717]"
            >
              Live website URL
            </label>
            <Input
              id={`${targetRoute}-website-url-input`}
              value={websiteInput}
              onChange={(e) => {
                setWebsiteInput(e.target.value);
                if (websiteError) setWebsiteError(null);
              }}
              placeholder="https://your-app.vercel.app"
              hasError={Boolean(websiteError)}
              aria-invalid={Boolean(websiteError)}
              aria-describedby={
                websiteError ? `${targetRoute}-url-error` : undefined
              }
            />
            {websiteError && (
              <p
                id={`${targetRoute}-url-error`}
                role="alert"
                className="flex items-center gap-1.5 text-[13px] text-[#912018]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{websiteError}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-stretch justify-between gap-3 pt-1 sm:flex-row sm:items-center">
          <p className="text-[14px] text-[#4D4D4D]">
            {backendLive
              ? "FastAPI backend connected."
              : "Demo mode: validates inputs and runs a simulated audit."}
          </p>

          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? "Validating..." : submitLabel}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {statusMessage && (
          <p
            role="alert"
            className="rounded-[6px] border border-[#b42318]/30 bg-[#fef3f2] px-3 py-2 text-[14px] text-[#912018]"
          >
            {statusMessage}
          </p>
        )}
      </form>
    </div>
  );
}
