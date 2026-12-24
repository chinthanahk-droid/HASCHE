# HASHE (Phases 1-3)

## Setup
1. Create a Supabase project.
2. SQL Editor: run `database/schema.sql`, then `database/policies.sql` (once each, on a new project).
3. Authentication: enable Email, turn OFF "Allow new users to sign up".
4. Authentication > Users > Add user (auto-confirm) for yourself, then run:
   `update profiles set role='admin', active=true, full_name='Your name' where email='you@example.com';`
5. Add other users the same way, then set role, leader and Active in Team management.
6. Storage: policies.sql creates the private `logos` bucket; nothing else to do.
7. Put your Project URL and anon key in `js/supabase.js`.

## Run locally
`python -m http.server 8000`, then open http://localhost:8000

## Deploy
Push this folder to a GitHub repository. In Cloudflare: Workers & Pages > Create > Pages > connect the repository. No build command; output directory `/`.

## Status
Done: project structure, database, access rules, sign in, roles, team management, company profile and logo, password change.
Not built yet: stock (4), orders (5), dashboards and reports (6), Excel import (7), barcodes and waybills (8), A4 printing and PDF (9), full testing (10).
Limitations: not yet tested against a live Supabase project. Creating users and resetting another user's password are done in the Supabase dashboard (doing it inside HASHE needs a secure server function).
