# 🌍 Tracet — Travel Journal & Map App

**Tracet** is a travel journal and social map. Travellers drop pins on the places they visit, keep a journal with photos and ratings, share their public pins with friends, chat in real time, and ask an AI travel assistant for personalised suggestions.

---

## Features

- **Interactive map:** drop pins anywhere, search places with Google Places, see your own and your friends' pins.
- **Travel journal:** photos, notes, ratings, tags and statistics (countries, cities, categories, pins per month).
- **Friends:** search users, send and accept friend requests, block and unblock.
- **Chat:** real-time messages and photos with read receipts and custom themes.
- **AI travel assistant:** Gemini, with Tracey (a local Ollama model) as an alternative; it knows your saved places and interests.
- **Recommendations:** places you have not visited, ranked by how well their tags match yours.
- **Accounts:** Firebase sign-in (email, Google), profile, optional SMS second step, full account deletion.

## Tech stack

| Part | Technology |
|---|---|
| App | React Native 0.86, Expo SDK 57 (development build), TypeScript |
| API | ASP.NET Core (.NET 10), Entity Framework Core, SQLite, SignalR |
| Sign-in and photos | Firebase Authentication, Firebase Storage |
| Maps | Apple Maps (iOS), Google Maps (Android), Google Places through the API, OpenStreetMap (city outlines) |
| AI | Google Gemini, Ollama (Tracey) |
| Tests | xUnit (API), Jest (app), GitHub Actions |

---

## Architecture

The repository holds two separate programs that talk over HTTP and a SignalR WebSocket.

- **Backend: Clean Architecture.** One project per layer. Dependencies point inward: `Domain` knows nothing, `Application` only knows `Domain`, and `Infrastructure` and `Api` plug into `Application`.
- **Frontend: Feature-based architecture.** Code is grouped by what the user can do. Each feature folder holds its own API calls, types, hooks and screens; screens never call `fetch` themselves.

```
TracetApp/
├── Tracet.slnx                  open this in Rider: backend projects + frontend
├── backend/
│   ├── Tracet.Domain/           entities, enums, constants
│   ├── Tracet.Application/      use cases and rules, one folder per feature
│   ├── Tracet.Infrastructure/   database, migrations, Firebase, Gemini, Tracey
│   ├── Tracet.Api/              controllers, SignalR hub, startup (the program you run)
│   ├── Tracet.Tests/            integration tests
│   └── data/                    local only: tracet.db, serviceAccountKey.json
└── frontend/
    ├── app.config.ts            Expo app config
    ├── firebase/                local only: Firebase app config files
    └── src/
        ├── index.ts             app entry
        ├── api/                 shared HTTP client (server address, token, timeouts, errors)
        ├── navigation/          screen list, first screen and the bottom tab bar
        ├── shared/              Photo component, image upload
        └── features/
            ├── auth/            sign-in, sign-up, onboarding
            ├── map/             map screen, markers, place search
            ├── pins/            create, edit, share pins
            ├── journal/         journal and statistics
            ├── friends/         friends, requests, blocking
            ├── chat/            conversations and live chat
            ├── ai/              travel assistant
            └── profile/         settings and profile
```

Inside a feature: `api.ts` (one line per endpoint), `types.ts` (response shapes), `use*.ts` hooks (data, loading and actions), `screens/` and `components/` (what the user sees). Screens and components only talk to hooks; they never import `api.ts`.

---

## Getting started

### Requirements

- .NET 10 SDK
- Node.js (current LTS) and npm
- Xcode (iOS) or Android Studio (Android)
- A Firebase project with Authentication and Storage enabled

Keep the repository outside folders synced by iCloud (such as Documents or Desktop): sync creates conflict copies of the database and build files.

### Local files (never committed)

| File | Where | What it is |
|---|---|---|
| `serviceAccountKey.json` | `backend/data/` | Firebase Admin key, used by the API to delete accounts and photos. Server only, never put it in the app. |
| `GoogleService-Info.plist` | `frontend/firebase/` | Firebase config for iOS |
| `google-services.json` | `frontend/firebase/` | Firebase config for Android |
| `.env` | `frontend/` | `EXPO_PUBLIC_API_URL` (your computer's network address, e.g. `http://192.168.1.8:5001`), `GOOGLE_MAPS_ANDROID_API_KEY` (map tiles on Android only), `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` |

### Run the API

```bash
cd backend/Tracet.Api
dotnet user-secrets set GeminiApiKey "<your-gemini-key>"
dotnet user-secrets set GoogleMapsApiKey "<your-server-side-google-key>"
dotnet run
```

`dotnet run` and Rider use the launch profile in `Properties/launchSettings.json`: development mode on `http://0.0.0.0:5001`. The API creates the SQLite database at `backend/data/tracet.db` on first start.

`GoogleMapsApiKey` is the key for place search. The app never talks to Google Places itself; it asks the API, which adds this key. Create it in Google Cloud as a separate key, restricted to the Places API and the Geocoding API (add an IP restriction once the server has a fixed address). The key in the app (`GOOGLE_MAPS_ANDROID_API_KEY`) should only allow the Maps SDK for Android, restricted to the app's package name and signing certificate. Tracey needs Ollama running locally (`Ollama:BaseUrl`, default `http://localhost:11434`).

### Run in production

Without `ASPNETCORE_ENVIRONMENT` the API starts in production mode: it redirects plain HTTP to HTTPS and sends an HSTS header. Provide HTTPS one of two ways:

- **Behind a reverse proxy or platform that ends TLS** (Azure App Service, Fly.io, nginx, Caddy): set `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` so the API trusts the proxy's `X-Forwarded-Proto`, and `ASPNETCORE_HTTPS_PORT=443` so redirects know where to go.
- **Kestrel with a certificate:** set `ASPNETCORE_URLS=https://+:443` and `ASPNETCORE_Kestrel__Certificates__Default__Path` / `__Password`.

Secrets come from environment variables instead of user-secrets: `GeminiApiKey`, `GoogleMapsApiKey`, `FIREBASE_SERVICE_ACCOUNT_KEY_PATH`, `DATABASE_CONNECTION_STRING`. Optionally `FIREBASE_PROJECT_ID` and `FIREBASE_STORAGE_BUCKET`: only photos stored in that bucket are accepted. Build the app with `EXPO_PUBLIC_API_URL` set to the `https://` address.

### Run the app

```bash
cd frontend
npm install
npx expo run:ios --device
```

That builds and installs the development build once (`npx expo run:android` for Android). After that, start Metro and open the app:

```bash
npx expo start --dev-client
```

The phone and the computer must be on the same Wi-Fi network.

---

## Tests

```bash
dotnet test Tracet.slnx
cd frontend && npm test
```

GitHub Actions runs both suites on every push and pull request.
