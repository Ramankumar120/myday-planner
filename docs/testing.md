# Testing

Run API checks:

```powershell
Set-Location apps\api
npm run build
npm test
npm run lint
```

Run web checks:

```powershell
Set-Location apps\web
npm run build
npm run lint
```

Run the mobile TypeScript check and bundle export:

```powershell
Set-Location apps\mobile
npm run typecheck
npx expo export --platform android
```

Current API tests cover service/controller wiring, task ownership/date guards, focus-session idempotency and ownership, environment validation, analytics empty-data behavior, and schedule ordering/conflicts/breaks.

The current repo does not yet have frontend component tests, full API end-to-end coverage for every endpoint, mobile behavior tests, or external provider integration tests. The Expo export validates a JS bundle; it is not an APK build. Do not treat the missing tests as passed.
