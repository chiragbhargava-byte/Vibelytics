export interface ValidationResult {
  valid: boolean;
  normalized?: string;
  error?: string;
}

const GITHUB_SHORTHAND_REGEX = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

/**
 * Validates and normalizes a GitHub repository URL or `owner/repo` shorthand.
 */
export function validateGitHubRepo(input: string): ValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Enter a GitHub repository URL or owner/repo.",
    };
  }

  if (GITHUB_SHORTHAND_REGEX.test(trimmed)) {
    const clean = trimmed.replace(/\.git$/, "");
    return {
      valid: true,
      normalized: `https://github.com/${clean}`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(
      trimmed.startsWith("http://") || trimmed.startsWith("https://")
        ? trimmed
        : `https://${trimmed}`
    );
  } catch {
    return {
      valid: false,
      error: "Invalid URL format. Example: https://github.com/acme/vibe-app",
    };
  }

  if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") {
    return {
      valid: false,
      error: "Repository URL must point to github.com.",
    };
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) {
    return {
      valid: false,
      error: "Include both owner and repository name (e.g. github.com/acme/app).",
    };
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/, "");
  if (!owner || !repo) {
    return {
      valid: false,
      error: "Include both owner and repository name.",
    };
  }

  return {
    valid: true,
    normalized: `https://github.com/${owner}/${repo}`,
  };
}

/**
 * Validates and normalizes a live or staging website URL.
 */
export function validateWebsiteUrl(input: string): ValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Enter the deployed website or preview URL.",
    };
  }

  const withProtocol =
    trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      error: "Invalid website URL. Example: https://app.example.com",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      error: "URL must use http:// or https://.",
    };
  }

  if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
    return {
      valid: false,
      error: "Enter a valid domain name (e.g. https://my-app.vercel.app).",
    };
  }

  return {
    valid: true,
    normalized: parsed.toString().replace(/\/$/, ""),
  };
}
