# Security Policy

## Supported Versions

SAMAALON is a hosted web application, not a versioned library. Security fixes
are made on the latest `main` branch and deployed to production.

| Version               | Supported          |
| --------------------- | ------------------ |
| 0.3.x (latest `main`) | :white_check_mark: |
| < 0.3.0               | :x:                |

Preview deployments and older branches do not receive security updates.

## Reporting a Vulnerability

Please report vulnerabilities privately through GitHub's private vulnerability
reporting:

https://github.com/Tani-Y3Ah/SAMAALON/security/advisories/new

Do **not** open a public issue, pull request, or discussion for a security
problem.

Include as much of the following as you can:

- A description of the issue and its impact
- Steps to reproduce, or a proof of concept
- The affected URL, route, or file
- Any prerequisites (account, browser, environment)

Please do not access other users' data, change or delete data, or disrupt the
service while testing. Use your own account and stop once you confirm the issue.

## What to Expect

- We aim to acknowledge reports within 3 business days.
- We will investigate and may ask for more details.
- If accepted, we will work on a fix and coordinate disclosure with you. We can
  credit you once the fix is deployed if you want.
- If declined, we will explain why.

This is a small project maintained on a best-effort basis. There is no bug
bounty program.

## Scope

In scope: the production app at https://samaalon.vercel.app, including
authentication, admin routes, reviews, favorites, profile, and uploads.

Out of scope: vulnerabilities in third-party services (Vercel, Supabase,
Google OAuth), social engineering, spam or denial of service, reports that
require access to someone else's account or secrets, and issues already known
or fixed on `main`.
