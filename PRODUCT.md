# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are job seekers preparing reusable resume material and role-specific resume versions. They are organizing personal experiences, matching those experiences to target job descriptions, reviewing AI rewrite suggestions, and exporting or editing a final resume draft.

## Product Purpose

ResumeAI helps users turn a personal information library into targeted resume versions. Success means the user can collect verified experience material, parse a JD, select relevant experiences, confirm or edit AI rewrites, and continue into a resume editor without losing control of truthfulness.

## Positioning

The product is an AI-assisted resume workbench with a human-in-the-loop rewrite loop: import or paste experience material, parse a JD, run explainable deterministic matching, generate per-experience STAR-style rewrite suggestions, then require user confirm/edit/reject decisions before resume creation.

## Operating Context

Core workflow:

- `/library`: maintain profile data and reusable experience blocks.
- `/match`: paste a JD, parse requirements, and review recommended experiences.
- `/rewrite/[id]`: compare original snapshots with AI rewrite suggestions, pending claims, and user decisions.
- `/resumes` and `/resume/[id]`: manage resume versions, edit content and presentation, preview A4 output, and use browser print-to-PDF.
- `/settings`: manage quota invitations, data deletion, and account deletion.

## Capabilities and Constraints

- Authentication, user-isolated data, quota tracking, admin management, settings privacy deletion, and local/staging deployment support exist in the app.
- Matching does not call an LLM and does not consume quota.
- Quota is consumed for import, JD parsing, and rewrite generation.
- The app intentionally does not include resume scoring.
- Resume content should come from confirmed user decisions rather than silently updating from later library changes.
- Local development uses SQLite; staging/production can use generated PostgreSQL schema commands.

## Brand Commitments

The product name is ResumeAI. The interface language is primarily Chinese while preserving product names, route concepts, and technical abbreviations such as JD, AI, PDF, and STAR where useful.

## Evidence on Hand

- Product and flow documentation: `web/README.md`.
- Current codebase: `web/src/app`.
- Current app routes include `/library`, `/match`, `/rewrite/[id]`, `/resumes`, `/resume/[id]`, `/settings`, `/login`, and `/register`.
- There is no verified external customer proof, hiring outcome, conversion rate, or large-scale satisfaction result in this workspace; future UI must not invent those claims.

## Product Principles

- Keep job seekers in control of truthfulness.
- Make the next step visible without implying a score or automated judgment.
- Preserve dense, repeat-use workflows while reducing intimidation.
- Separate source material, AI suggestions, user-confirmed text, and final resume output.
- Prefer reusable material organization over one-off prompt generation.
