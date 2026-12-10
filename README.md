# MDMS – Meter Data Management System

## Deploy the PostgreSQL branch

The `deployment-postgresql` branch uses PostgreSQL through Npgsql. On startup the API applies the PostgreSQL migration and populates an empty database with demonstration data. To keep existing SQL Server users, readings, and bills, plan a separate data transfer before deploying against the intended database.

1. Create a Render PostgreSQL database and a Docker web service in the same region. Point the web service at this branch and set its root directory to `backend/MDMS.API`. The Dockerfile listens on Render's default port, `10000`.
2. Set these API environment variables in Render.

   | Variable | Value |
   | --- | --- |
   | `ConnectionStrings__DefaultConnection` | Npgsql connection string using the database's internal host. Example format `Host=…;Port=5432;Database=…;Username=…;Password=…;SSL Mode=Require`. |
   | `Jwt__Key` | A private, randomly generated signing key of at least 32 bytes. |
   | `Jwt__Issuer` and `Jwt__Audience` | Stable identifiers for the API and its frontend clients. |
   | `Seed__Password` | A private password for the demonstration accounts created in an empty database. |
   | `Cors__AllowedOrigins__0` and `Frontend__BaseUrl` | The deployed Vercel origin, such as `https://your-project.vercel.app`, without a trailing slash. |
   | `Smtp__Host`, `Smtp__Port`, `Smtp__From`, `Smtp__Username`, `Smtp__Password` | SMTP settings for password setup and recovery emails. |

3. In the Vercel frontend project, set `VITE_API_BASE_URL` to the Render API URL with `/api` appended and redeploy the frontend.

Render's free web services block outbound SMTP on ports 25, 465, and 587. This affects account setup emails and password resets with the existing SMTP configuration. [Render free tier limits](https://render.com/docs/free#free-web-services)

For local development, supply a PostgreSQL connection string through `ConnectionStrings__DefaultConnection` or .NET user secrets. Use the database's external host if connecting to Render from your machine. Update the SQL Server connection in user secrets only after keeping a private copy if you still need it on another branch.

See [Render web services](https://render.com/docs/web-services) and [Npgsql connection parameters](https://www.npgsql.org/doc/connection-string-parameters.html) for hosting and connection details. The phase-specific setup notes below describe earlier SQL Server versions of the project.

## Phase 1: Foundation and Navigation

MDMS is a web application for managing electricity consumption, smart meters, customer billing, distribution zones and enterprise-level monitoring.

## Technology Stack

- React
- TypeScript
- Vite
- React Router DOM
- Axios
- Recharts
- ASP.NET Core Web API
- Entity Framework Core
- Microsoft SQL Server
- Git and GitHub

## User Roles

### End-user

- Dashboard
- Bills and Payments
- Bill Details
- Meter Data
- Alerts and Notifications
- Profile and Settings

### Zone Admin

- Dashboard
- Meter Management
- Meter Details
- User Management
- Reports and Analytics
- Alerts
- Settings

### Enterprise

- Dashboard
- Zone Management
- Zone Details
- Meter Management
- User and Role Management
- Reports and Analytics
- Alerts
- Audit Logs
- Settings and Configuration

## Prerequisites

- Node.js and npm
- .NET 10 SDK
- Microsoft SQL Server
- SQL Server Management Studio
- Git
- Visual Studio Code

## Setup Instructions

Clone the shared repository and run npm install from the project root.

Navigate to backend/MDMS.API and configure the SQL Server connection string in appsettings.json.

Restore the backend packages using dotnet restore.

Install the compatible Entity Framework Core CLI if required.

Run dotnet ef database update to create the database.

Start the backend using:

    dotnet run --urls http://localhost:5000

Open a separate terminal in the project root and start the frontend:

    npm run dev

Frontend: http://localhost:5173

Backend: http://localhost:5000/api

## Phase 1 Scope

Phase 1 focuses on navigation, reusable components, read-only API integration, dashboards, tables, charts and form validation.

Authentication is simulated using a temporary role switcher. Forms validate user input but do not save changes.

Real authentication, authorisation, payment processing, emails, live monitoring and file export are outside the current phase.

The SQL Server database contains generated demonstration data only.

## Team Contributions

Person 1: Application foundation, authentication, end-user pages, shared profile and routing.

Person 2: SQL Server database, ASP.NET Core Web API, analytics and zone admin pages.

Person 3: Shared reusable components and enterprise pages.

## Git Workflow

Each task is developed on a separate feature branch. Changes are submitted through pull requests, reviewed by teammates and merged into main.

## Future Development

The application will be extended according to the requirements released in Phase 2 and Phase 3.

## Phase 2 – Behaviour and Access

Phase 2 extends the Meter Data Management System with authenticated access, role-based authorization, persistent database operations and reporting functionality.

### Technology Stack

- Frontend: React, TypeScript, Vite
- Backend: ASP.NET Core Web API, C#
- Database: Microsoft SQL Server
- ORM: Entity Framework Core
- Authentication: JWT and ASP.NET Core PasswordHasher
- Email: Gmail SMTP using MailKit
- Charts: Recharts
- Maps: Google Maps JavaScript API
- CSV: CsvHelper and Papa Parse
- PDF: jsPDF and jsPDF-AutoTable

### Backend Configuration

Configure the SQL Server connection string, JWT signing key, Gmail SMTP credentials and demo account password using .NET User Secrets.

Do not commit database passwords, JWT signing keys or SMTP app passwords.

Set `Frontend:BaseUrl` to the deployed frontend address so password setup and recovery emails link to the correct host. Development defaults to `http://localhost:5173`.

Apply EF Core migrations before starting the backend.

```powershell
cd backend/MDMS.API
dotnet restore
dotnet ef database update
dotnet run --urls http://localhost:5000
```

### Frontend Configuration

Create a local `.env` file using `.env.example` and configure the Google Maps API key.

The zone form uses bundled PIN-code coordinates derived from the [All India Pincode Directory](https://www.data.gov.in/resource/all-india-pincode-directory-till-last-month), Department of Posts, Ministry of Communications, Government of India, snapshot dated 3 October 2025, licensed under the [Government Open Data License – India](https://www.data.gov.in/Godl). The [mirrored snapshot](https://github.com/devzoy/indian-pincode/blob/main/data/raw-data.csv.gz) was reduced to median post-office coordinates for each PIN with usable coordinates. Coordinates represent the postal area approximately.

```powershell
npm install
npm run dev
```

### User Roles

- Enterprise: System-wide zone, user and meter administration.
- Zone Admin: Management of customers, meters and reports within the assigned zone.
- Consumer: Access to personal bills, consumption readings, notifications and profile.

### Security

Passwords are hashed before storage. Protected API endpoints validate JWT authentication and enforce role-based access and resource ownership. Password reset links are time-limited and invalidated after use.

### Email Integration

Gmail SMTP is used to deliver automatically generated account credentials and password reset links. Gmail app passwords are configured through .NET User Secrets.

### Phase 2 Features

The implementation includes authenticated navigation, data management, persistent settings, profile management, server-side tables, CSV operations, report generation, calculated consumption charts, Google Maps and notification management.

Refer to the final testing checklist for verified functionality.

## Live Meter Reading Simulator

MDMS includes an ASP.NET Core background service that simulates incoming electricity meter readings for active meters.

The simulator supports:

- Configurable reading intervals between 10 and 30 seconds.
- Daily electricity consumption patterns.
- Different consumption levels for domestic, commercial and industrial meters.
- Random consumption variations.
- Occasional consumption spikes and missing readings.
- Automatic cumulative meter reading updates.

### Start the simulator

From the repository root, run:

```powershell
.\scripts\Start-ReadingSimulator.ps1
```

To change the reading interval:

```powershell
.\scripts\Start-ReadingSimulator.ps1 -IntervalSeconds 10
```

Stop any existing backend instance before running this script.

### Stop the simulator

Press Ctrl+C in the simulator terminal.

The simulator is disabled by default during normal application startup.

### Live frontend updates

Dashboards, consumption charts and reading tables periodically retrieve updated data through authenticated API endpoints.

The polling interval is normally 10 seconds. Polling stops when the corresponding component is unmounted and skips requests while the browser tab is hidden.

Charts use aggregated consumption data, and reading tables use server-side pagination to reduce network traffic.

### Implementation notes

The simulator generates accelerated demonstration data. Each reading represents a configurable simulated consumption interval. It does not communicate with physical electricity meters.

Run only one simulator instance against a database. Continuous simulation should be limited to development and demonstration environments.

## Automatic Alert Engine

The backend automatically evaluates meter readings
against the thresholds configured by each Zone Admin.

Supported rules:

- High consumption
- Low consumption
- Abnormal reading frequency
- Inactive meter

Consumption thresholds are measured in kWh per reading.
Frequency is measured in seconds.
Inactivity duration is measured in days.

The alert engine runs after simulated readings are
saved and also runs periodically in the background.

Duplicate unresolved alerts for the same meter and
rule are prevented.

Alert lifecycle:

Open -> Acknowledged -> Resolved

Zone administrators acknowledge and resolve alerts
with notes. Status changes are recorded in the audit log.

Consumers receive notifications for their own meters.
Zone administrators receive critical alert notifications.

Resolved alerts are excluded from active dashboard
and map counts.

Start the backend with live readings:

.\scripts\Start-ReadingSimulator.ps1

The backend runs on http://localhost:5000.

## Notification Delivery

MDMS supports automatic in-app notifications,
email delivery using Gmail SMTP and simulated SMS.

### Notification events

- New electricity bill
- Upcoming payment due date
- Overdue payment
- Successful payment
- Meter threshold alerts
- Critical alerts for zone administrators

### Delivery preferences

External delivery respects consumer preferences,
zone settings and enterprise settings.

### Background processing

NotificationBackgroundService processes recent
notifications automatically.

PaymentReminderBackgroundService generates
upcoming and overdue payment reminders.

### Duplicate prevention

A unique notification/channel index prevents
duplicate external delivery reservations.

A unique reminder deduplication key prevents
repeated payment reminders.

### Configuration

Configure Gmail SMTP with a Google App Password in the backend's .NET user secrets.
Keep `NotificationDelivery:Enabled` set to `false` until you have configured a real
test recipient. Set it to `true` and restart the backend to enable delivery.
The default polling interval is 30 seconds and the default lookback is 24 hours.

SMS delivery is simulated and does not require
an external SMS gateway.

### Delivery history

Enterprise administrators can view delivery
history, channel, status and failure details
from the Notification deliveries page at
`/enterprise/notification-deliveries`.

### Known limitations

Failed deliveries are recorded but are not
automatically retried.

Interrupted deliveries may require manual review.

SMTP acceptance does not guarantee that an
email reaches the recipient's inbox.

## Enterprise Policies

MDMS applies centrally configured enterprise policies
to authenticated users.

### Audit Trail

Important authentication, CRUD, import, export,
billing, payment and alert operations are recorded
in the audit log.

### Retention

Reading and audit retention settings control the
visibility of historical records.

Preview retention cleanup:

.\scripts\Run-Retention.ps1

Execute cleanup after reviewing the preview:

.\scripts\Run-Retention.ps1 -Execute

Automatic physical deletion is disabled by default.

Bills, payments and unbilled meter readings are
preserved.

### Automatic Logout

The frontend monitors user inactivity using the
configured enterprise session timeout.

Expired sessions redirect to the Session Expired page.

JWT authentication and token invalidation remain
enforced by the backend. Browser activity controls the inactivity timer.
Background requests do not reset it.

### Localisation

Language and timezone come from Enterprise settings. The JavaScript Intl API
formats amounts, numbers and dates. Billing dates keep their calendar day.

The official electricity tariff and payment
denomination remain INR.

### Permissions

Enterprise administrators can enable or disable
supported role permissions.

The backend enforces permissions in addition to
existing role and ownership restrictions.

## Quality and Performance

### Error Handling

The application uses a global React Error Boundary,
route-level error handling and reusable API error states.

Backend exceptions are logged and converted into safe
HTTP error responses.

### Accessibility

The application supports keyboard navigation,
accessible form labels, visible focus indicators,
dialog focus management and accessible table controls.

Reduced-motion preferences are respected.

### Responsive Design

The interface supports desktop, tablet and mobile
screen sizes.

Navigation collapses into a mobile drawer, dashboard
cards adapt to available space, and large tables
scroll horizontally within their containers.

### Performance

The application uses:

- Lazy-loaded routes
- Server-side pagination
- Debounced search
- Memoized chart components
- Limited chart data points
- EF Core read-only query optimization
- Database indexes
- Controlled background polling

### Code Quality

Run ESLint:

npm run lint

Build the frontend:

npm run build

Build the backend:

dotnet build backend/MDMS.API
