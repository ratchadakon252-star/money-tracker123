# Rules for any AI agent editing this app (AI Studio, Copilot, Claude, etc.)

This app was rebuilt on purpose to fix security and data-loss bugs. Keep these:

1. **No backend server for data.** All data goes from the browser to Firestore. Do not add Express
   routes, `server.ts`, JSON files on disk, or any API that reads or writes user data.
   `server.mjs` only serves the built files in `dist/`.
2. **Never loosen `firestore.rules`.** Each user may only touch `users/{their uid}/...`.
   Never write `allow read, write: if true`. If you change data fields, change
   `firestore.rules` and `src/lib/validate.ts` together.
3. **Sign-in is Firebase Auth only** (Google, or email + password). No "type an email to log in".
4. **Money is whole satang (integers).** Never store baht as a float.
5. **Dates are local `YYYY-MM-DD`** from `src/lib/dates.ts`. Never use `toISOString()` for a day.
6. **No Gmail or Google Sheets scopes.** Sharing uses the Web Share API; export is CSV.
7. **No AI in the free app.** Advice comes from `src/lib/tips.ts`: fixed rules on the user's own
   numbers, on the device. Every rule stays quiet when the data is too thin. Do not add an AI SDK
   unless the owner asks (planned only for a paid version; the old Gemini code is in git at 1ef92f8).
8. Run `npm test` and `npm run build` after changes. Both must pass.
