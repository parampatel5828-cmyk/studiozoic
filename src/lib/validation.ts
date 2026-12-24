export interface ContactPayload {
  name: string;
  email: string;
  company: string;
  service: string;
  requirements: string;
  budget?: string;
  website?: string; // Honeypot field
}

export type ContactField =
  | "name"
  | "email"
  | "company"
  | "service"
  | "requirements"
  | "budget";

export type ContactValidationErrors = Partial<Record<ContactField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function sanitizeInput(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

export function validateContactPayload(input: Partial<ContactPayload>): {
  valid: boolean;
  errors: ContactValidationErrors;
  data: ContactPayload;
} {
  const data: ContactPayload = {
    name: sanitizeInput(input.name),
    email: sanitizeInput(input.email),
    company: sanitizeInput(input.company),
    service: sanitizeInput(input.service),
    requirements: sanitizeInput(input.requirements),
    budget: sanitizeInput(input.budget),
    website: sanitizeInput(input.website),
  };

  const errors: ContactValidationErrors = {};

  if (data.name.length < 2) {
    errors.name = "Please enter your name (at least 2 characters).";
  } else if (data.name.length > 120) {
    errors.name = "Name must be 120 characters or fewer.";
  }

  if (!data.email) {
    errors.email = "Please enter a valid email address.";
  } else if (!EMAIL_PATTERN.test(data.email) || data.email.length > 200) {
    errors.email = "Please enter a valid email address.";
  }

  if (data.company.length < 2) {
    errors.company = "Please enter your brand or company name.";
  } else if (data.company.length > 140) {
    errors.company = "Brand or company name must be 140 characters or fewer.";
  }

  if (data.service.length < 2) {
    errors.service = "Please select a primary service discipline.";
  } else if (data.service.length > 120) {
    errors.service = "Service selection is invalid.";
  }

  if (data.requirements.length < 15) {
    errors.requirements =
      "Please share a brief overview of your project (at least 15 characters).";
  } else if (data.requirements.length > 4000) {
    errors.requirements = "Project description must be 4000 characters or fewer.";
  }

  if (data.budget && data.budget.length > 80) {
    errors.budget = "Budget selection must be 80 characters or fewer.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}
