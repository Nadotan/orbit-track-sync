<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Calendar writes use authenticated server functions with a server-validated management role; member reads and personal visibility use RLS to prevent browser-side privilege escalation.
- Calendar-created meetings stay synchronized through a database trigger so event changes and meeting changes commit atomically.
- Cache avatar signing in the session-owned QueryClient keyed by user and object paths; refresh profile data normally and expire URLs before their signed lifetime ends.
- Batch overdue-reminder recipient reads within a sweep and reuse its mentor set; preserve schedules, per-task delivery, and successful-delivery deduplication.
- Run unit tests with the dedicated Vitest configuration, without the application Vite transforms, so authenticated handlers can be tested with mocked authentication and delivery rather than rewritten RPC stubs.
- Keep password recovery on public routes; capture the recovery hash before auth initialization and let the client consume tokens once, so email links never bounce through protected pages.
