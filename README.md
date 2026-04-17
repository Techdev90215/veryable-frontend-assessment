## Veryable Frontend Challenge

### **Goal**

This challenge assesses your proficiency in **React** and **Next.js**, including concepts like **API calls** and handling **loading** and **error states**.

---

### **Problem Statement**

1.  **Clone the starter repository** using the provided link: [Github Repo](https://github.com/Veryable/Frontend-Assessment).
2.  Make a `GET` API call to the endpoint: `https://frontend-challenge.veryableops.com/`. This endpoint provides the data for rendering.

## Project layout

| Path | Purpose |
| ---- | ------- |
| `src/app/page.tsx` | Home route; renders the dashboard |
| `src/app/layout.tsx` | Root layout, MUI cache + theme |
| `src/components/OpsDashboard.tsx` | Client UI: fetch, filters, table, dialogs |
| `src/lib/normalizeOps.ts` | Maps API field variants to typed `Op` / `Operator` |
| `src/lib/operatorAttendance.ts` | Read/write check-in/out in `localStorage` |
| `src/types/ops.ts` | Shared TypeScript types |
| `src/theme/` | MUI theme and `ThemeProvider` |